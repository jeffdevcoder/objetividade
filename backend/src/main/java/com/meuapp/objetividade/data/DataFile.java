package com.meuapp.objetividade.data;

import com.meuapp.objetividade.finance.TransactionType;
import com.meuapp.objetividade.task.Recurrence;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;

/**
 * Arquivo com todos os dados de um usuário ("Salvar informações" / "Importar dados").
 * Os campos {@code id} são apenas referências internas do arquivo: na importação
 * todos os registros recebem ids novos e as ligações são refeitas a partir deles.
 */
public record DataFile(
        String app,
        int version,
        LocalDateTime exportedAt,
        Profile profile,
        List<TagData> tags,
        List<TaskData> tasks,
        List<CategoryData> financeCategories,
        List<TransactionData> transactions,
        List<RecurringData> recurringTransactions,
        List<SubjectData> subjects,
        List<SessionData> studySessions,
        List<GoalData> goals,
        List<NoteData> notes) {

    public static final String APP = "objetividade";
    public static final int VERSION = 1;

    public record Profile(String name, String avatar, String avatarImage, Set<String> hiddenAvatars) {}

    public record TagData(Long id, String name, String color) {}

    public record TaskData(Long id, String title, String description, String emoji, Recurrence recurrence,
                           LocalDate startDate, LocalDate endDate, LocalTime time, boolean active, boolean urgent,
                           Long tagId, Set<DayOfWeek> weekdays, int position,
                           List<SubtaskData> subtasks, List<CompletionData> completions) {}

    public record SubtaskData(String title, int position, List<LocalDate> completions) {}

    public record CompletionData(LocalDate date, LocalDateTime completedAt) {}

    public record CategoryData(Long id, String name, String emoji, String color, TransactionType type) {}

    public record TransactionData(Long id, TransactionType type, long amountCents, String description,
                                  Long categoryId, LocalDate date, String installmentGroup,
                                  Integer installmentNumber, Integer installmentTotal,
                                  boolean paid, Long paidIncomeId) {}

    public record RecurringData(Long id, TransactionType type, long amountCents, String description,
                                Long categoryId, int dayOfMonth, LocalDate startMonth, LocalDate endMonth,
                                List<PaymentData> payments) {}

    public record PaymentData(LocalDate month, Long incomeId) {}

    public record SubjectData(Long id, String name, String emoji, String color) {}

    public record SessionData(Long subjectId, LocalDate date, int seconds, String description) {}

    public record GoalData(String title, String description, String emoji, LocalDate deadline,
                           LocalDate achievedOn, int position, LocalDateTime createdAt, List<StepData> steps) {}

    public record StepData(String title, boolean done, int position) {}

    public record NoteData(String title, String description, String emoji, LocalDate date,
                           LocalDate doneOn, int position, LocalDateTime createdAt) {}
}
