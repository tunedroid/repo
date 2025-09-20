{
    "name": "ChatHistory",
    "type": "object",
    "properties": {
      "user_name": {
        "type": "string",
        "description": "Name of the user who sent the message"
      },
      "message": {
        "type": "string",
        "description": "The message content"
      },
      "response": {
        "type": "string",
        "description": "Neptune's response"
      },
      "message_type": {
        "type": "string",
        "enum": [
          "voice",
          "text"
        ],
        "default": "text",
        "description": "How the message was sent"
      }
    },
    "required": [
      "user_name",
      "message",
      "response"
    ]
  }