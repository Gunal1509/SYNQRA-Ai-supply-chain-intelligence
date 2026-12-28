package synqra.backend.controller;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import synqra.backend.dto.AiChatRequestDto;
import synqra.backend.dto.AiChatResponseDto;
import synqra.backend.service.AiChatService;

// This REST controller exposes POST /ai/chat so authenticated users (and Postman)
// can send prompts to Spring AI and receive LLM-generated answers.
// API keys remain strictly on the backend and are never sent to React.
@RestController
@RequestMapping("/ai")
@CrossOrigin(origins = "http://localhost:5173")
public class AiController {

    private final AiChatService aiChatService;

    // Constructor dependency injection.
    public AiController(AiChatService aiChatService) {
        this.aiChatService = aiChatService;
    }

    // Receives a prompt in JSON, calls AiChatService, and returns the LLM reply.
    @PostMapping("/chat")
    public AiChatResponseDto chat(@Valid @RequestBody AiChatRequestDto request) {
        return aiChatService.generateReply(request.getPrompt());
    }
}
