package synqra.backend.dto;

import jakarta.validation.constraints.NotBlank;

// This DTO holds the incoming JSON request for POST /ai/chat.
// @NotBlank ensures empty or whitespace-only prompts are rejected with HTTP 400.
public class AiChatRequestDto {

    @NotBlank(message = "Prompt is required")
    private String prompt;

    public AiChatRequestDto() {
    }

    public String getPrompt() {
        return prompt;
    }

    public void setPrompt(String prompt) {
        this.prompt = prompt;
    }
}
