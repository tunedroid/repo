{
    "name": "Memory",
    "type": "object",
    "properties": {
      "user_name": {
        "type": "string",
        "description": "Name of the household member this memory belongs to"
      },
      "memory_text": {
        "type": "string",
        "description": "The actual memory content"
      },
      "category": {
        "type": "string",
        "description": "Category or type of memory",
        "default": "general"
      },
      "importance": {
        "type": "string",
        "enum": [
          "low",
          "medium",
          "high"
        ],
        "default": "medium",
        "description": "Importance level of this memory"
      }
    },
    "required": [
      "user_name",
      "memory_text"
    ]
  }