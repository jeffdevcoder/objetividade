package com.meuapp.objetividade.note;

import com.meuapp.objetividade.task.ReorderRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/notes")
public class NoteController {

    private final NoteService service;

    public NoteController(NoteService service) {
        this.service = service;
    }

    @GetMapping
    public List<NoteView> list(Principal principal) {
        return service.list(principal.getName());
    }

    @PostMapping
    public ResponseEntity<NoteView> create(@Valid @RequestBody NoteRequest body, Principal principal) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(principal.getName(), body));
    }

    @PutMapping("/reorder")
    public ResponseEntity<Void> reorder(@RequestBody ReorderRequest body, Principal principal) {
        service.reorder(principal.getName(), body.ids());
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}")
    public NoteView update(@PathVariable Long id, @Valid @RequestBody NoteRequest body, Principal principal) {
        return service.update(principal.getName(), id, body);
    }

    @PatchMapping("/{id}/done")
    public NoteView setDone(@PathVariable Long id, @RequestBody NoteDoneRequest body, Principal principal) {
        return service.setDone(principal.getName(), id, body.done());
    }

    @PatchMapping("/{id}/emoji")
    public ResponseEntity<Void> setEmoji(@PathVariable Long id, @Valid @RequestBody NoteEmojiRequest body,
                                         Principal principal) {
        service.setEmoji(principal.getName(), id, body.emoji());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Principal principal) {
        service.delete(principal.getName(), id);
        return ResponseEntity.noContent().build();
    }
}
