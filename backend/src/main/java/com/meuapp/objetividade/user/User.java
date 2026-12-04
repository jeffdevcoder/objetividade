package com.meuapp.objetividade.user;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(length = 64)
    private String avatar;

    /** Foto enviada pelo usuário (só no programa desktop), como data URL JPEG. */
    @Lob
    @Column(name = "avatar_image")
    private String avatarImage;

    /** Fotos padrão que o usuário excluiu da própria lista, separadas por vírgula. */
    @Column(name = "hidden_avatars", length = 512)
    private String hiddenAvatars;

    public java.util.Set<String> getHiddenAvatars() {
        if (hiddenAvatars == null || hiddenAvatars.isBlank()) return new java.util.TreeSet<>();
        return new java.util.TreeSet<>(java.util.Arrays.asList(hiddenAvatars.split(",")));
    }

    public void setHiddenAvatars(java.util.Collection<String> files) {
        this.hiddenAvatars = files == null || files.isEmpty() ? null : String.join(",", new java.util.TreeSet<>(files));
    }

    public String getAvatarImage() {
        return avatarImage;
    }

    public void setAvatarImage(String avatarImage) {
        this.avatarImage = avatarImage;
    }

    public String getAvatar() {
        return avatar;
    }

    public void setAvatar(String avatar) {
        this.avatar = avatar;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}
