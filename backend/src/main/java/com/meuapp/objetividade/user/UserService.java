package com.meuapp.objetividade.user;

import java.util.Set;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserService {
    private final UserRepository repository;
    private final PasswordEncoder encoder;


    public UserService(UserRepository repository, PasswordEncoder encoder) {
        this.repository = repository;
        this.encoder = encoder;
    }

    public boolean emailExists(String email) {
        return repository.existsByEmail(email.toLowerCase());
    }

    public void checkAvailable(String name, String email) {
        if (repository.existsByNameIgnoreCase(name)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este nome de usuário já está em uso"
            );
        }

        if (repository.existsByEmail(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este e-mail já está cadastrado"
            );
        }
    }

    public User createVerified(String name, String email, String passwordHash) {
        checkAvailable(name, email);

        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordHash);
        return repository.save(user);
    }

    public User findByEmail(String email) {
        return repository.findByEmail(email.toLowerCase()).orElseThrow();
    }

    public static final Set<String> AVATARS = Set.of(
            "asuka.webp", "goku.jpeg", "ichigo.jpeg", "luffy.jpeg", "nami.jpeg",
            "naruto.jpeg", "rey.jpeg", "robin.jpg", "sailormoon.jpeg", "shinji.jpeg", "zoro.jpeg");

    /** Valor de {@code avatar} que indica a foto enviada pelo usuário. */
    public static final String UPLOADED_AVATAR = "upload";
    private static final String JPEG_PREFIX = "data:image/jpeg;base64,";
    private static final int MAX_IMAGE_CHARS = 400_000;

    /** Confere se é uma imagem JPEG em data URL, do jeito que o frontend gera. */
    public static boolean isValidAvatarImage(String image) {
        if (image == null || image.length() > MAX_IMAGE_CHARS || !image.startsWith(JPEG_PREFIX)) return false;
        try {
            byte[] bytes = java.util.Base64.getDecoder().decode(image.substring(JPEG_PREFIX.length()));
            return bytes.length > 3 && (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    public User uploadAvatar(String email, String image) {
        if (!isValidAvatarImage(image)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Imagem inválida");
        }
        User user = findByEmail(email);
        user.setAvatarImage(image);
        user.setAvatar(UPLOADED_AVATAR);
        return repository.save(user);
    }

    /**
     * Exclui uma foto da lista do usuário: a enviada é apagada; uma foto padrão só some
     * para ele. Se era a foto em uso, o perfil fica sem foto.
     */
    public User deleteAvatar(String email, String avatar) {
        User user = findByEmail(email);
        if (UPLOADED_AVATAR.equals(avatar)) {
            if (user.getAvatarImage() == null) throw notFound();
            user.setAvatarImage(null);
        } else if (avatar != null && AVATARS.contains(avatar)) {
            java.util.Set<String> hidden = user.getHiddenAvatars();
            hidden.add(avatar);
            user.setHiddenAvatars(hidden);
        } else {
            throw notFound();
        }
        if (avatar.equals(user.getAvatar())) user.setAvatar(null);
        return repository.save(user);
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Foto não encontrada");
    }

    public User updateAvatar(String email, String avatar) {
        User user = findByEmail(email);
        boolean uploaded = UPLOADED_AVATAR.equals(avatar) && user.getAvatarImage() != null;
        boolean preset = avatar != null && AVATARS.contains(avatar) && !user.getHiddenAvatars().contains(avatar);
        if (avatar != null && !uploaded && !preset) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Foto de perfil inválida");
        }
        user.setAvatar(avatar);
        return repository.save(user);
    }

    public User updateName(String email, String name) {
        User user = findByEmail(email);
        String clean = name.trim();
        if (repository.existsByNameIgnoreCaseAndIdNot(clean, user.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este nome de usuário já está em uso");
        }
        user.setName(clean);
        return repository.save(user);
    }

    public User changeEmail(String email, String newEmail, String currentPassword) {
        User user = findByEmail(email);
        checkPassword(user, currentPassword);

        String clean = newEmail.trim().toLowerCase();
        if (!clean.equals(user.getEmail()) && repository.existsByEmail(clean)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este e-mail já está cadastrado");
        }
        user.setEmail(clean);
        return repository.save(user);
    }

    public void changePassword(String email, String currentPassword, String newPassword) {
        User user = findByEmail(email);
        checkPassword(user, currentPassword);
        user.setPassword(encoder.encode(newPassword));
        repository.save(user);
    }

    private void checkPassword(User user, String password) {
        if (!encoder.matches(password, user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Senha atual incorreta");
        }
    }

    public boolean nameExists(String name) {
        return repository.existsByNameIgnoreCase(name.trim());
    }
}
