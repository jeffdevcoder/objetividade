package com.meuapp.objetividade.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

/** Quem usava um avatar que saiu da lista volta para "sem foto" (evita imagem quebrada). */
@Component
class RemovedAvatarCleanup {

    private static final Logger log = LoggerFactory.getLogger(RemovedAvatarCleanup.class);

    private final UserRepository users;

    RemovedAvatarCleanup(UserRepository users) {
        this.users = users;
    }

    @EventListener(ApplicationReadyEvent.class)
    void clearRemovedAvatars() {
        Set<String> valid = new HashSet<>(UserService.AVATARS);
        valid.add(UserService.UPLOADED_AVATAR);
        int cleared = users.clearAvatarsNotIn(valid);
        if (cleared > 0) log.info("Avatar removido da lista: {} usuário(s) voltaram para sem foto", cleared);
    }
}
