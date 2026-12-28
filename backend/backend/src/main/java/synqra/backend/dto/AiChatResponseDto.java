package synqra.backend.dto;

// This DTO represents the JSON response returned by POST /ai/chat.
public class AiChatResponseDto {

    private String prompt;
    private String response;
    private String model;

    public AiChatResponseDto() {
    }

    public AiChatResponseDto(String prompt, String response, String model) {
        this.prompt = prompt;
        this.response = response;
        this.model = model;
    }

    public String getPrompt() {
        return prompt;
    }

    public void setPrompt(String prompt) {
        this.prompt = prompt;
    }

    public String getResponse() {
        return response;
    }

    public void setResponse(String response) {
        this.response = response;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }
}
