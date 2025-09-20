{
    "name": "HouseholdMember",
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "description": "Name of the household member"
      },
      "pin": {
        "type": "string",
        "description": "A 4-digit PIN for verification",
        "maxLength": 4,
        "minLength": 4
      },
      "voicePassphrase": {
        "type": "string",
        "description": "A secret spoken passphrase for voice verification"
      }
    },
    "required": [
      "name"
    ]
  }