package synqra.backend.config;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

// This configuration class creates a Spring AI ChatClient bean.
// ChatClient is the main Spring AI object used to send prompts to an LLM
// (such as OpenAI) and receive generated text responses.
@Configuration
public class AiConfig {

    // Spring Boot auto-configures ChatClient.Builder using the OpenAI starter
    // and credentials from application.properties / environment variables.
    @Bean
    public ChatClient chatClient(ChatClient.Builder builder) {
        return builder
                .defaultSystem(
                        "You are SYNQRA AI, a helpful supply chain assistant. "
                                + "Keep answers clear, accurate, and beginner-friendly."
                )
                .build();
    }
}
