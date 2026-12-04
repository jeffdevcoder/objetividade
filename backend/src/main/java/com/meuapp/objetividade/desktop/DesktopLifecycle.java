package com.meuapp.objetividade.desktop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.Profile;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;

/**
 * No programa desktop o servidor é iniciado pela janela (Electron) e conversa com ela pela
 * entrada padrão: "stop" encerra o servidor com calma, e se a janela morrer (a entrada fecha)
 * o servidor também se encerra, para não ficar rodando sozinho.
 */
@Component
@Profile("desktop")
public class DesktopLifecycle {

    private final ConfigurableApplicationContext context;

    public DesktopLifecycle(ConfigurableApplicationContext context) {
        this.context = context;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void watchParent() {
        Thread t = new Thread(() -> {
            try (BufferedReader in = new BufferedReader(new InputStreamReader(System.in))) {
                String line;
                while ((line = in.readLine()) != null && !line.trim().equals("stop")) {
                    // ignora qualquer outra coisa
                }
            } catch (IOException ignored) {
                // entrada fechada: encerra do mesmo jeito
            }
            System.exit(SpringApplication.exit(context));
        }, "desktop-lifecycle");
        t.setDaemon(true);
        t.start();
    }
}
