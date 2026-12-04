package com.meuapp.objetividade.data;

import org.springframework.dao.DataAccessException;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/data")
public class DataController {

    private final DataTransferService service;

    public DataController(DataTransferService service) {
        this.service = service;
    }

    @GetMapping("/export")
    public ResponseEntity<DataFile> export(Principal principal) {
        String filename = "objetividade-dados-" + LocalDate.now() + ".json";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(filename).build().toString())
                .body(service.export(principal.getName()));
    }

    @PostMapping("/import")
    public ResponseEntity<Void> importAll(@RequestBody DataFile file, Principal principal) {
        try {
            service.importAll(principal.getName(), file);
        } catch (DataAccessException | jakarta.persistence.PersistenceException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Não foi possível importar: o arquivo contém dados inválidos");
        }
        return ResponseEntity.noContent().build();
    }
}
