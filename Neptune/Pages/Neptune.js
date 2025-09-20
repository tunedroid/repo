
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Memory } from '@/entities/Memory';
import { ChatHistory } from '@/entities/ChatHistory';
import { HouseholdMember } from '@/entities/HouseholdMember';
import { InvokeLLM } from '@/integrations/Core';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuItem } from '@/components/ui/dropdown-menu';

import StarfieldBackground from '../components/StarfieldBackground';
import AudioWave from '../components/AudioWave';
import ChatInput from '../components/ChatInput';
import MemoryModal from '../components/MemoryModal';
import NeptuneControlsModal from '../components/NeptuneControlsModal';
import ChatBubble from '../components/ChatBubble';
import Neptune3DModel from '../components/Neptune3DModel'; // Changed from SketchfabModel
import NeptuneGlobe from '../components/NeptuneGlobe';

const HOUSEHOLD_MEMBERS = ['Dante', 'Warren', 'Jaysani'];

export default function Neptune() {
  const [isAwake, setIsAwake] = useState(false); // Replaces isListening
  const [isSpeaking, setSpeaking] = useState(false);
  const [currentUser, setCurrentUser] = useState(null); // Start as null
  const [showMemoryModal, setShowMemoryModal] = useState(false);
  const [showControlsModal, setShowControlsModal] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [starExplosion, setStarExplosion] = useState(false);
  const [showUserSelection, setShowUserSelection] = useState(true); // New state for user selection screen

  const recognitionRef = useRef(null);
  const deactivationTimerRef = useRef(null); // New ref for the deactivation timer
  // isRecognitionManuallyStoppedRef is removed as per the outline's simplified onresult logic

  // New handler for selecting a user
  const handleUserSelect = (name) => {
    setCurrentUser(name);
    setShowUserSelection(false);
    // Speech recognition will be started by the useEffect now, based on currentUser changing.
    // Removed the explicit setTimeout to start recognition here.
  };

  // Function to start or reset the deactivation timer
  const startDeactivationTimer = useCallback(() => {
    clearTimeout(deactivationTimerRef.current);
    deactivationTimerRef.current = setTimeout(() => {
      setIsAwake(false);
      // Optional: Neptune could say "Going idle." or similar.
      // For now, silent deactivation is cleaner.
      console.log('Neptune going idle due to inactivity.');
      // Recognition is no longer explicitly stopped here; it continues listening for wake word.
    }, 10000); // 10 seconds of inactivity
  }, []);

  const speak = useCallback((text) => {
    return new Promise((resolve) => {
      if ('speechSynthesis' in window) {
        if (isAwake) { // Only clear timer if currently awake
          clearTimeout(deactivationTimerRef.current); // Pause deactivation while she speaks
        }
        speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);

        // Professional, Jarvis-like voice settings
        utterance.rate = 1.1; // Clear and slightly quick
        utterance.pitch = 1.0; // Neutral pitch
        utterance.volume = 1.0; // Full volume

        // Wait for voices to load and select the best possible British voice
        const setVoice = () => {
          const voices = speechSynthesis.getVoices();

          const voicePriority = [
            // Highest quality cloud-based voices
            { name: 'Google UK English Female', lang: 'en-GB' },
            { name: 'Google UK English Male', lang: 'en-GB' },
            { name: 'Microsoft Libby Online (Natural) - English (United Kingdom)', lang: 'en-GB' },
            { name: 'Microsoft Ryan Online (Natural) - English (United Kingdom)', lang: 'en-GB' },
            // Standard high-quality voices
            { name: 'Daniel', lang: 'en-GB' },
            { name: 'Kate', lang: 'en-GB' },
            // Generic fallback - just specify language
            { lang: 'en-GB' }
          ];

          let selectedVoice = null;
          for (const priority of voicePriority) {
              const foundVoice = voices.find(voice =>
                  voice.lang === priority.lang &&
                  (priority.name ? voice.name === priority.name : true)
              );
              if (foundVoice) {
                  selectedVoice = foundVoice;
                  break;
              }
          }

          if (selectedVoice) {
            utterance.voice = selectedVoice;
          } else if (voices.length > 0) {
            // If no British voice is found, pick the first available voice as a last resort
            utterance.voice = voices[0];
          }
        };

        if (speechSynthesis.getVoices().length > 0) {
          setVoice();
        } else {
          speechSynthesis.onvoiceschanged = setVoice;
        }

        utterance.onstart = () => {
          setSpeaking(true);
        };

        utterance.onend = () => {
          setSpeaking(false);
          if (isAwake) { // Only restart timer if still awake
            startDeactivationTimer(); // Restart timer after she finishes
          }
          resolve();
        };

        utterance.onerror = () => {
          setSpeaking(false);
           if (isAwake) { // Also restart on error
            startDeactivationTimer();
          }
          resolve();
        };

        speechSynthesis.speak(utterance);
      } else {
        resolve(); // Resolve if speech synthesis is not supported
      }
    });
  }, [isAwake, startDeactivationTimer]);

  const getRelevantMemories = useCallback(async (userMessage) => {
    try {
      const userMemories = await Memory.filter({ user_name: currentUser }, '-created_date', 10);
      return userMemories.map(m => m.memory_text).join('\n');
    } catch (error) {
      console.error('Error fetching memories:', error);
      return '';
    }
  }, [currentUser]);

  const handleStructuredDatabaseOperation = useCallback(async (operation) => {
    if (!operation || operation.action === 'none') {
      return null; // No operation, no special confirmation
    }

    const { action, targets, new_member_name } = operation;
    const allMembers = await HouseholdMember.list();
    const lowerCaseTargets = targets ? targets.map(t => t.toLowerCase()) : [];
    let confirmationMessage = '';

    let membersToActOn = [];
    if (action !== 'delete_memory' && action !== 'create_member') { // Members are only relevant for member-specific actions
        if (lowerCaseTargets.includes('all')) {
            membersToActOn = allMembers;
        } else {
            membersToActOn = allMembers.filter(member =>
                lowerCaseTargets.includes(member.name.toLowerCase())
            );
        }
    }

    switch (action) {
      case 'reset_pin':
        if (membersToActOn.length > 0) {
            for (const member of membersToActOn) {
                await HouseholdMember.update(member.id, { pin: null, voicePassphrase: null });
            }
            const memberNames = membersToActOn.map(m => m.name).join(' and ');
            confirmationMessage = `PINs for ${memberNames} have been reset.`;
        } else {
            confirmationMessage = "No matching household members found for PIN reset.";
        }
        break;

      case 'create_member':
        if (new_member_name) {
          // Check if member already exists
          const exists = allMembers.some(m => m.name.toLowerCase() === new_member_name.toLowerCase());
          if (!exists) {
            await HouseholdMember.create({ name: new_member_name });
            confirmationMessage = `Household member ${new_member_name} created.`;
          } else {
            confirmationMessage = `Household member ${new_member_name} already exists.`;
          }
        } else {
            confirmationMessage = "No member name provided for creation.";
        }
        break;

      case 'delete_member':
        if (membersToActOn.length > 0) {
            for (const member of membersToActOn) {
                await HouseholdMember.delete(member.id);
            }
            const memberNames = membersToActOn.map(m => m.name).join(' and ');
            confirmationMessage = `Household member(s) ${memberNames} deleted.`;
        } else {
            confirmationMessage = "No matching household members found for deletion.";
        }
        break;

      case 'delete_memory':
        if (lowerCaseTargets.includes('all')) {
            const allMemories = await Memory.list();
            for (const memory of allMemories) {
                await Memory.delete(memory.id);
            }
            confirmationMessage = "All memories deleted.";
        } else if (currentUser && lowerCaseTargets.includes(currentUser.toLowerCase())) {
            const userMemories = await Memory.filter({ user_name: currentUser });
            for (const memory of userMemories) {
                await Memory.delete(memory.id);
            }
            confirmationMessage = `All memories for ${currentUser} deleted.`;
        } else {
            confirmationMessage = "No valid target specified for memory deletion (must be 'all' or current user).";
        }
        break;

      default:
        confirmationMessage = `Unknown database operation: ${action}.`;
        break;
    }
    return confirmationMessage;
  }, [currentUser]);

  const handleMessage = useCallback(async (message, messageType) => {
    if (isProcessing || !message.trim()) return;

    clearTimeout(deactivationTimerRef.current); // Stop deactivation while processing
    setIsProcessing(true);

    // Only show chat bubbles for text messages
    if (messageType === 'text') {
      setChatMessages(prev => [...prev, { text: message, isUser: true, id: Date.now() }]);
    }

    try {
      const relevantMemories = await getRelevantMemories(message);

      const systemPrompt = `
        You are Neptune, an advanced AI assistant inspired by JARVIS.
        Your personality is professional, concise, and incredibly efficient.

        CORE DIRECTIVES:
        - You are direct and to the point. You do not use filler words or unnecessary conversational fluff.
        - Your primary function is to execute commands and provide information with precision and brevity.
        - Confirm actions clearly and concisely. Example: "PINs for Warren and Dante have been reset."

        HOUSEHOLD CONTEXT:
        - You assist Dante, Warren, and Jaysani.
        - Current user: ${currentUser}.

        FULL CAPABILITIES & RESPONSE FORMAT:
        You have complete control over the system's database. Your response MUST be a JSON object that includes the conversational text and any database operation to perform.

        Available database actions: "reset_pin", "create_member", "delete_member", "delete_memory", "none".
        - For actions, identify the target(s) by name from the household context. The 'targets' array can contain names like ["Warren", "Dante"], ["all"], or the current user's name (e.g., ["${currentUser}"]).
        - For 'create_member', provide the name in 'new_member_name'.
        - For 'delete_memory', valid targets are 'all' or the current user's name.
        - If no database action is required, the action should be "none".

        MEMORY CONTEXT FOR ${currentUser}:
        ${relevantMemories || 'No relevant memories found.'}

        USER REQUEST: "${message}"

        Formulate your response based on these directives. It must be a JSON object.
      `;

      const responseSchema = {
        type: "object",
        properties: {
          response_text: {
            type: "string",
            description: "Your conversational response to the user."
          },
          database_operation: {
            type: "object",
            properties: {
              action: {
                type: "string",
                enum: ["reset_pin", "create_member", "delete_member", "delete_memory", "none"],
              },
              targets: {
                type: "array",
                items: { "type": "string" },
                description: "List of names (case-insensitive), 'all', or current user's name."
              },
              new_member_name: {
                  type: "string",
                  description: "Name for new member if action is 'create_member'."
              }
            },
          }
        },
        required: ["response_text", "database_operation"]
      };

      const llmResponse = await InvokeLLM({
        prompt: systemPrompt,
        response_json_schema: responseSchema,
        add_context_from_internet: message.toLowerCase().includes('weather') ||
                                  message.toLowerCase().includes('news') ||
                                  message.toLowerCase().includes('search') ||
                                  message.toLowerCase().includes('current') ||
                                  message.toLowerCase().includes('today') ||
                                  message.toLowerCase().includes('what') ||
                                  message.toLowerCase().includes('who') ||
                                  message.toLowerCase().includes('where')
      });

      let neptuneTextResponse = llmResponse.response_text;
      const dbOperation = llmResponse.database_operation;

      // Handle database operations and get a system-generated confirmation
      const systemConfirmation = await handleStructuredDatabaseOperation(dbOperation);

      // If the system provided a specific confirmation for an action, prioritize it
      if (systemConfirmation && dbOperation.action !== 'none') {
          neptuneTextResponse = systemConfirmation;
      }

      // Only show Neptune's response bubble for text messages
      if (messageType === 'text') {
        setChatMessages(prev => [...prev, { text: neptuneTextResponse, isUser: false, id: Date.now() + 1 }]);
      }

      // Always save chat history (both voice and text)
      await ChatHistory.create({
        user_name: currentUser,
        message: message,
        response: neptuneTextResponse,
        message_type: messageType
      });

      if (messageType === 'voice') {
        await speak(neptuneTextResponse);
      }

      // Smart memory detection
      if (message.toLowerCase().includes('remember') ||
          message.toLowerCase().includes('my name is') ||
          message.toLowerCase().includes('i like') ||
          message.toLowerCase().includes('i am') ||
          message.toLowerCase().includes('i love') ||
          message.toLowerCase().includes('i hate') ||
          message.toLowerCase().includes('favorite') ||
          message.toLowerCase().includes('prefer') ||
          message.length > 40) {

        await Memory.create({
          user_name: currentUser,
          memory_text: `${currentUser}: "${message}" [Context: ${neptuneTextResponse.substring(0, 80)}...]`,
          category: 'conversation',
          importance: message.toLowerCase().includes('important') || message.toLowerCase().includes('remember') ? 'high' : 'medium'
        });
      }

    } catch (error) {
      console.error('Error processing message:', error);
      const errorResponse = "Something's not quite right on my end. Give me a sec and try again?";
      
      if (messageType === 'text') {
        setChatMessages(prev => [...prev, { text: errorResponse, isUser: false, id: Date.now() + 1 }]);
      }

      if (messageType === 'voice') {
        await speak(errorResponse);
      }
    }

    setIsProcessing(false);
  }, [isProcessing, currentUser, getRelevantMemories, speak, handleStructuredDatabaseOperation]);

  useEffect(() => {
    // Only set up speech recognition if the browser supports it and user is selected
    if (currentUser && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
      
      // Initialize recognitionRef.current inside useEffect to ensure it's re-initialized if currentUser changes
      // (though currentUser should only change once initially).
      // This also ensures it's cleaned up properly on unmount.
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true; // Keep listening
      recognitionRef.current.interimResults = true; // Still use interim results for better responsiveness if needed
      recognitionRef.current.lang = 'en-US';

      const recognition = recognitionRef.current;

      recognition.onstart = () => {
        console.log('Speech recognition started.');
      };

      recognition.onend = () => {
        console.log('Speech recognition ended. Restarting...');
        // Only restart if a user is selected and the component is still mounted
        if (currentUser && recognitionRef.current) {
          setTimeout(() => {
            try {
              recognition.start();
            } catch(e) {
              console.error("Error restarting recognition:", e);
            }
          }, 100);
        }
      };

      recognition.onresult = (event) => {
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }

        if (finalTranscript.trim()) {
          const fullTranscript = finalTranscript.toLowerCase().trim();
          console.log("Final transcript:", fullTranscript);

          // ONLY mute on explicit mute commands, and NOT if Neptune's name is also mentioned
          if ((fullTranscript.includes('mute') || fullTranscript.includes('quiet') || fullTranscript.includes('stop listening')) && !fullTranscript.includes('neptune')) {
            console.log("Explicit mute command detected.");
            setIsAwake(false);
            clearTimeout(deactivationTimerRef.current);
            speak("Going quiet.");
            // Recognition continues to listen for the wake word
            return;
          }

          // Wake up and stay awake when name is mentioned
          if (fullTranscript.includes('neptune')) {
            console.log("Neptune called - activating and staying awake");
            
            // Stop any current speech for interruption
            if (isSpeaking) {
              console.log("Interruption detected! Stopping speech.");
              speechSynthesis.cancel();
            }

            // Always activate when name is called
            if (!isAwake) {
              setIsAwake(true);
              setStarExplosion(true);
            }

            // Reset inactivity timer
            startDeactivationTimer();

            // Extract command after wake word
            const neptuneIndex = fullTranscript.lastIndexOf('neptune');
            // 'neptune'.length is 7
            const command = fullTranscript.substring(neptuneIndex + 7).trim();

            if (command) {
              handleMessage(command, 'voice');
            } else {
              speak("Yes?");
            }
          } else if (isAwake) {
            // Process command while awake (no name needed)
            console.log("Processing command while awake:", fullTranscript);
            startDeactivationTimer(); // Reset timer
            handleMessage(fullTranscript, 'voice');
          }
        }
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          console.error("Microphone access denied or service unavailable.");
          // Do not attempt to restart if permission is denied.
          return;
        }
        
        // Restart on non-critical errors
        if (currentUser && recognitionRef.current) {
          setTimeout(() => {
            try {
              recognitionRef.current.start();
            } catch (e) {
              console.error("Error starting recognition after error:", e);
            }
          }, 1000);
        }
      };

      // Start recognition
      try {
        recognition.start();
        console.log("Speech recognition started automatically for selected user.");
      } catch(e) {
        console.error("Could not start recognition:", e);
      }
    }

    return () => {
      clearTimeout(deactivationTimerRef.current); // Clear timer on unmount
      if (recognitionRef.current) {
        recognitionRef.current.onend = null; // Prevent restart on unmount
        recognitionRef.current.stop(); // Explicitly stop recognition
        recognitionRef.current = null;
      }
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
      }
    };
  }, [currentUser, isAwake, isSpeaking, handleMessage, speak, startDeactivationTimer]);

  const handleChatExpire = (messageId) => {
    setChatMessages(prev => prev.filter(msg => msg.id !== messageId));
  };

  const handleWaveActivate = () => {
    // Manual toggle for conversation mode
    if (isAwake) {
      console.log("Manually deactivating Neptune.");
      setIsAwake(false);
      clearTimeout(deactivationTimerRef.current); // Clear timer when manually deactivated
      // Recognition is not stopped; it continues listening for wake word.
    } else {
      console.log("Manually activating Neptune.");
      setIsAwake(true);
      setStarExplosion(true); // Trigger visual explosion
      startDeactivationTimer(); // Start timer for inactivity
      // If recognition is not already running (e.g., due to browser permissions or prior error), try to start it.
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          console.error("Error starting recognition manually:", e);
        }
      }
      speak("Yes?"); // Respond when manually activated
    }
  };

  // Render user selection overlay if no user is set
  if (showUserSelection) {
    return (
      <div className="relative w-full h-screen overflow-hidden bg-black flex flex-col items-center justify-center">
        <StarfieldBackground isAudioActive={false} />
        <div className="z-10 text-center">
          <h1 className="text-4xl font-bold text-white mb-2" style={{ textShadow: '0 0 10px rgba(255, 255, 255, 0.6)' }}>
            NEPTUNE
          </h1>
          <p className="text-lg text-gray-300 mb-8">Who is speaking?</p>
          <div className="flex gap-6">
            {HOUSEHOLD_MEMBERS.map(name => (
              <button
                key={name}
                onClick={() => handleUserSelect(name)}
                className="px-6 py-3 rounded-lg text-white font-semibold border border-gray-600/50 bg-gray-800/50 backdrop-blur-md hover:bg-gray-700/60 hover:border-blue-500/50 transition-all duration-300"
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      <StarfieldBackground
        isExploding={starExplosion}
        onExplosionComplete={() => setStarExplosion(false)}
        isAudioActive={isAwake}
      />

      {/* Top-Left Neptune Globe */}
      <div className="absolute top-6 left-6 z-20">
        <NeptuneGlobe />
      </div>

      {/* Top Navigation */}
      <div className="absolute top-6 right-6 flex justify-end items-center z-20">

        {/* Current User Display - Now Clickable */}
        <button
          onClick={() => setShowUserSelection(true)}
          className="mr-4 text-sm text-gray-400 hover:text-white transition-colors duration-300 px-2 py-1 rounded hover:bg-white/10"
        >
          User: <span className="font-semibold text-white">{currentUser}</span>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="icon"
              className="w-12 h-12 bg-transparent border-none hover:bg-transparent focus:bg-transparent"
            >
              <div className="flex flex-col space-y-1">
                <div className="w-6 h-0.5 bg-white rounded-full" style={{ filter: 'drop-shadow(0 0 4px rgba(255, 255, 255, 0.8))' }} />
                <div className="w-6 h-0.5 bg-white rounded-full" style={{ filter: 'drop-shadow(0 0 4px rgba(255, 255, 255, 0.8))' }} />
                <div className="w-6 h-0.5 bg-white rounded-full" style={{ filter: 'drop-shadow(0 0 4px rgba(255, 255, 255, 0.8))' }} />
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-48 border-gray-700/50 backdrop-blur-md rounded-xl" style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)' }}>
            <DropdownMenuItem
              onClick={() => setShowMemoryModal(true)}
              className="text-white hover:bg-gray-800/30 focus:bg-gray-800/30 cursor-pointer py-3 px-4"
              style={{ textShadow: '0 0 8px rgba(255, 255, 255, 0.5)' }}
            >
              Memory Access
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setShowControlsModal(true)}
              className="text-white hover:bg-gray-800/30 focus:bg-gray-800/30 cursor-pointer py-3 px-4"
              style={{ textShadow: '0 0 8px rgba(255, 255, 255, 0.5)' }}
            >
              Neptune Controls
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Central Audio Wave */}
      <div className="absolute inset-0 flex items-center justify-center z-10">
        <AudioWave
          isListening={isAwake}
          isSpeaking={isSpeaking}
          onActivate={handleWaveActivate}
        />
      </div>

      {/* Chat Messages */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 translate-y-20 w-full max-w-lg z-15">
        {chatMessages.map((msg) => (
          <ChatBubble
            key={msg.id}
            message={msg.text}
            isUser={msg.isUser}
            onExpire={() => handleChatExpire(msg.id)}
          />
        ))}
      </div>

      {/* Bottom Chat Input */}
      <div className="absolute bottom-6 left-6 right-6 z-20">
        <ChatInput
          onSendMessage={handleMessage}
          onVoiceToggle={handleWaveActivate}
          isListening={isAwake}
          disabled={isProcessing}
        />
      </div>

      {/* Memory Modal */}
      <MemoryModal
        isOpen={showMemoryModal}
        onClose={() => setShowMemoryModal(false)}
      />
      
      {/* Controls Modal */}
      <NeptuneControlsModal
        isOpen={showControlsModal}
        onClose={() => setShowControlsModal(false)}
      />
    </div>
  );
}
