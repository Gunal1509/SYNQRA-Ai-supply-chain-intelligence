package synqra.backend.service;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import synqra.backend.dto.AiChatResponseDto;

// This service communicates with the configured LLM through Spring AI's ChatClient.
// It checks that the API key and prompt are valid, sends the prompt to the LLM,
// and handles provider or empty-response errors safely.
@Service
public class AiChatService {

    private final ChatClient chatClient;
    private final String openAiApiKey;
    private final String modelName;

    // Constructor dependency injection for ChatClient and safe environment-backed settings.
    public AiChatService(
            ChatClient chatClient,
            @Value("${spring.ai.openai.api-key:}") String openAiApiKey,
            @Value("${spring.ai.openai.chat.options.model:gpt-4o-mini}") String modelName) {

        this.chatClient = chatClient;
        this.openAiApiKey = openAiApiKey;
        this.modelName = modelName;
    }

    // Sends a user prompt to the LLM and returns the AI-generated response.
    public AiChatResponseDto generateReply(String prompt) {
        if (prompt == null || prompt.trim().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Prompt must not be empty."
            );
        }

        // Prevent calling the LLM if the OPENAI_API_KEY environment variable is missing.
        if (openAiApiKey == null
                || openAiApiKey.trim().isEmpty()
                || "not-configured".equals(openAiApiKey.trim())) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "LLM API key is not configured. Please set the OPENAI_API_KEY environment variable."
            );
        }

        try {
            String aiReply = chatClient.prompt()
                    .user(prompt.trim())
                    .call()
                    .content();

            if (aiReply == null || aiReply.trim().isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "The LLM returned an empty response."
                );
            }

            return new AiChatResponseDto(prompt.trim(), aiReply, modelName);

        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            // Do not expose raw API keys or sensitive stack details in the HTTP response.
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Failed to get response from the LLM provider: " + ex.getMessage()
            );
        }
    }
}
