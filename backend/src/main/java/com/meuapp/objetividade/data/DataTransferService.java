package com.meuapp.objetividade.data;

import com.meuapp.objetividade.data.DataFile.*;
import com.meuapp.objetividade.finance.FinanceCategory;
import com.meuapp.objetividade.finance.RecurringPayment;
import com.meuapp.objetividade.finance.RecurringTransaction;
import com.meuapp.objetividade.finance.Transaction;
import com.meuapp.objetividade.goal.Goal;
import com.meuapp.objetividade.goal.GoalStep;
import com.meuapp.objetividade.note.Note;
import com.meuapp.objetividade.study.StudySession;
import com.meuapp.objetividade.study.Subject;
import com.meuapp.objetividade.task.*;
import com.meuapp.objetividade.user.User;
import com.meuapp.objetividade.user.UserService;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DataTransferService {

    private final EntityManager em;
    private final UserService users;

    public DataTransferService(EntityManager em, UserService users) {
        this.em = em;
        this.users = users;
    }

    // ---------------------------------------------------------------- exportação

    @Transactional(readOnly = true)
    public DataFile export(String email) {
        User user = users.findByEmail(email);

        Map<Long, List<CompletionData>> taskDone = list(
                "select c from TaskCompletion c where c.task.user = :u order by c.date", TaskCompletion.class, user)
                .stream().collect(Collectors.groupingBy(c -> c.getTask().getId(),
                        Collectors.mapping(c -> new CompletionData(c.getDate(), c.getCompletedAt()), Collectors.toList())));

        Map<Long, List<java.time.LocalDate>> subtaskDone = list(
                "select c from SubtaskCompletion c where c.subtask.task.user = :u order by c.date", SubtaskCompletion.class, user)
                .stream().collect(Collectors.groupingBy(c -> c.getSubtask().getId(),
                        Collectors.mapping(SubtaskCompletion::getDate, Collectors.toList())));

        List<TagData> tags = list("select t from Tag t where t.user = :u order by t.id", Tag.class, user).stream()
                .map(t -> new TagData(t.getId(), t.getName(), t.getColor()))
                .toList();

        List<TaskData> tasks = list("select t from Task t where t.user = :u order by t.id", Task.class, user).stream()
                .map(t -> new TaskData(t.getId(), t.getTitle(), t.getDescription(), t.getEmoji(), t.getRecurrence(),
                        t.getStartDate(), t.getEndDate(), t.getTime(), t.isActive(), t.isUrgent(),
                        t.getTag() != null ? t.getTag().getId() : null,
                        new TreeSet<>(t.getWeekdays()), t.getPosition(),
                        t.getSubtasks().stream()
                                .map(s -> new SubtaskData(s.getTitle(), s.getPosition(),
                                        subtaskDone.getOrDefault(s.getId(), List.of())))
                                .toList(),
                        taskDone.getOrDefault(t.getId(), List.of())))
                .toList();

        List<CategoryData> categories = list(
                "select c from FinanceCategory c where c.user = :u order by c.id", FinanceCategory.class, user).stream()
                .map(c -> new CategoryData(c.getId(), c.getName(), c.getEmoji(), c.getColor(), c.getType()))
                .toList();

        List<TransactionData> transactions = list(
                "select t from Transaction t where t.user = :u order by t.id", Transaction.class, user).stream()
                .map(t -> new TransactionData(t.getId(), t.getType(), t.getAmountCents(), t.getDescription(),
                        t.getCategory() != null ? t.getCategory().getId() : null, t.getDate(),
                        t.getInstallmentGroup(), t.getInstallmentNumber(), t.getInstallmentTotal(),
                        t.isPaid(), t.getPaidIncomeId()))
                .toList();

        Map<Long, List<PaymentData>> payments = list(
                "select p from RecurringPayment p where p.recurring.user = :u order by p.month", RecurringPayment.class, user)
                .stream().collect(Collectors.groupingBy(p -> p.getRecurring().getId(),
                        Collectors.mapping(p -> new PaymentData(p.getMonth(), p.getIncomeId()), Collectors.toList())));

        List<RecurringData> recurring = list(
                "select r from RecurringTransaction r where r.user = :u order by r.id", RecurringTransaction.class, user).stream()
                .map(r -> new RecurringData(r.getId(), r.getType(), r.getAmountCents(), r.getDescription(),
                        r.getCategory() != null ? r.getCategory().getId() : null, r.getDayOfMonth(),
                        r.getStartMonth(), r.getEndMonth(), payments.getOrDefault(r.getId(), List.of())))
                .toList();

        List<SubjectData> subjects = list(
                "select s from Subject s where s.user = :u order by s.id", Subject.class, user).stream()
                .map(s -> new SubjectData(s.getId(), s.getName(), s.getEmoji(), s.getColor()))
                .toList();

        List<SessionData> sessions = list(
                "select s from StudySession s where s.user = :u order by s.date, s.id", StudySession.class, user).stream()
                .map(s -> new SessionData(s.getSubject().getId(), s.getDate(), s.getSeconds(), s.getDescription()))
                .toList();

        List<GoalData> goals = list("select g from Goal g where g.user = :u order by g.id", Goal.class, user).stream()
                .map(g -> new GoalData(g.getTitle(), g.getDescription(), g.getEmoji(), g.getDeadline(),
                        g.getAchievedOn(), g.getPosition(), g.getCreatedAt(),
                        g.getSteps().stream().map(s -> new StepData(s.getTitle(), s.isDone(), s.getPosition())).toList()))
                .toList();

        List<NoteData> notes = list("select n from Note n where n.user = :u order by n.id", Note.class, user).stream()
                .map(n -> new NoteData(n.getTitle(), n.getDescription(), n.getEmoji(), n.getDate(),
                        n.getDoneOn(), n.getPosition(), n.getCreatedAt()))
                .toList();

        return new DataFile(DataFile.APP, DataFile.VERSION, LocalDateTime.now(),
                new Profile(user.getName(), user.getAvatar(), user.getAvatarImage(), user.getHiddenAvatars()),
                tags, tasks, categories, transactions, recurring, subjects, sessions, goals, notes);
    }

    // ---------------------------------------------------------------- importação

    /** Substitui todos os dados do usuário pelos dados do arquivo. */
    @Transactional
    public void importAll(String email, DataFile file) {
        check(file != null && DataFile.APP.equals(file.app()), "Este arquivo não é um arquivo de dados do Objetividade");
        check(file.version() >= 1 && file.version() <= DataFile.VERSION,
                "Este arquivo foi gerado por uma versão mais nova do Objetividade");

        User user = users.findByEmail(email);
        deleteAll(user);

        if (file.profile() != null) {
            String image = UserService.isValidAvatarImage(file.profile().avatarImage())
                    ? file.profile().avatarImage() : null;
            Set<String> hidden = new TreeSet<>();
            if (file.profile().hiddenAvatars() != null) {
                file.profile().hiddenAvatars().stream()
                        .filter(f -> f != null && UserService.AVATARS.contains(f))
                        .forEach(hidden::add);
            }

            user.setAvatarImage(image);
            user.setHiddenAvatars(hidden);
            String avatar = file.profile().avatar();
            boolean valid = avatar != null && (UserService.UPLOADED_AVATAR.equals(avatar)
                    ? image != null
                    : UserService.AVATARS.contains(avatar) && !hidden.contains(avatar));
            user.setAvatar(valid ? avatar : null);
        }

        Map<Long, Tag> tags = new HashMap<>();
        for (TagData d : safe(file.tags())) {
            check(d.name() != null && d.color() != null, "Etiqueta inválida no arquivo");
            Tag t = new Tag();
            t.setUser(user);
            t.setName(d.name());
            t.setColor(d.color());
            em.persist(t);
            if (d.id() != null) tags.put(d.id(), t);
        }

        for (TaskData d : safe(file.tasks())) {
            check(d.title() != null && d.recurrence() != null && d.startDate() != null, "Tarefa inválida no arquivo");
            Task t = new Task();
            t.setUser(user);
            t.setTitle(d.title());
            t.setDescription(d.description());
            t.setEmoji(d.emoji());
            t.setRecurrence(d.recurrence());
            t.setStartDate(d.startDate());
            t.setEndDate(d.endDate());
            t.setTime(d.time());
            t.setActive(d.active());
            t.setUrgent(d.urgent());
            t.setTag(d.tagId() != null ? tags.get(d.tagId()) : null);
            t.setPosition(d.position());
            if (d.weekdays() != null) t.getWeekdays().addAll(d.weekdays());
            em.persist(t);

            for (SubtaskData sd : safe(d.subtasks())) {
                check(sd.title() != null, "Subtarefa inválida no arquivo");
                Subtask s = new Subtask(t, sd.title());
                s.setPosition(sd.position());
                t.getSubtasks().add(s);
                em.persist(s);
                for (var date : new LinkedHashSet<>(safe(sd.completions()))) {
                    em.persist(new SubtaskCompletion(s, date));
                }
            }

            Set<java.time.LocalDate> seen = new HashSet<>();
            for (CompletionData cd : safe(d.completions())) {
                check(cd.date() != null, "Conclusão de tarefa inválida no arquivo");
                if (!seen.add(cd.date())) continue;
                TaskCompletion c = new TaskCompletion(t, cd.date());
                if (cd.completedAt() != null) c.setCompletedAt(cd.completedAt());
                em.persist(c);
            }
        }

        Map<Long, FinanceCategory> categories = new HashMap<>();
        for (CategoryData d : safe(file.financeCategories())) {
            check(d.name() != null && d.emoji() != null && d.color() != null, "Categoria inválida no arquivo");
            FinanceCategory c = new FinanceCategory();
            c.setUser(user);
            c.setName(d.name());
            c.setEmoji(d.emoji());
            c.setColor(d.color());
            if (d.type() != null) c.setType(d.type());
            em.persist(c);
            if (d.id() != null) categories.put(d.id(), c);
        }

        Map<Long, Transaction> transactions = new HashMap<>();
        Map<Transaction, Long> pendingPaidLinks = new LinkedHashMap<>();
        for (TransactionData d : safe(file.transactions())) {
            check(d.type() != null && d.description() != null && d.date() != null, "Lançamento inválido no arquivo");
            Transaction t = new Transaction();
            t.setUser(user);
            t.setType(d.type());
            t.setAmountCents(d.amountCents());
            t.setDescription(d.description());
            t.setCategory(d.categoryId() != null ? categories.get(d.categoryId()) : null);
            t.setDate(d.date());
            t.setInstallmentGroup(d.installmentGroup());
            t.setInstallmentNumber(d.installmentNumber());
            t.setInstallmentTotal(d.installmentTotal());
            t.setPaid(d.paid());
            em.persist(t);
            if (d.id() != null) transactions.put(d.id(), t);
            if (d.paidIncomeId() != null) pendingPaidLinks.put(t, d.paidIncomeId());
        }
        pendingPaidLinks.forEach((t, oldIncomeId) -> {
            Transaction income = transactions.get(oldIncomeId);
            t.setPaidIncomeId(income != null ? income.getId() : null);
        });

        for (RecurringData d : safe(file.recurringTransactions())) {
            check(d.type() != null && d.description() != null && d.startMonth() != null,
                    "Lançamento recorrente inválido no arquivo");
            RecurringTransaction r = new RecurringTransaction();
            r.setUser(user);
            r.setType(d.type());
            r.setAmountCents(d.amountCents());
            r.setDescription(d.description());
            r.setCategory(d.categoryId() != null ? categories.get(d.categoryId()) : null);
            r.setDayOfMonth(d.dayOfMonth());
            r.setStartMonth(d.startMonth());
            r.setEndMonth(d.endMonth());
            em.persist(r);

            Set<java.time.LocalDate> seen = new HashSet<>();
            for (PaymentData pd : safe(d.payments())) {
                check(pd.month() != null, "Pagamento recorrente inválido no arquivo");
                if (!seen.add(pd.month())) continue;
                RecurringPayment p = new RecurringPayment();
                p.setRecurring(r);
                p.setMonth(pd.month());
                Transaction income = pd.incomeId() != null ? transactions.get(pd.incomeId()) : null;
                p.setIncomeId(income != null ? income.getId() : null);
                em.persist(p);
            }
        }

        Map<Long, Subject> subjects = new HashMap<>();
        for (SubjectData d : safe(file.subjects())) {
            check(d.name() != null && d.emoji() != null && d.color() != null, "Matéria inválida no arquivo");
            Subject s = new Subject();
            s.setUser(user);
            s.setName(d.name());
            s.setEmoji(d.emoji());
            s.setColor(d.color());
            em.persist(s);
            if (d.id() != null) subjects.put(d.id(), s);
        }

        for (SessionData d : safe(file.studySessions())) {
            Subject subject = d.subjectId() != null ? subjects.get(d.subjectId()) : null;
            check(subject != null && d.date() != null, "Sessão de estudo inválida no arquivo");
            StudySession s = new StudySession();
            s.setUser(user);
            s.setSubject(subject);
            s.setDate(d.date());
            s.setSeconds(d.seconds());
            s.setDescription(d.description());
            em.persist(s);
        }

        for (GoalData d : safe(file.goals())) {
            check(d.title() != null && d.deadline() != null, "Meta inválida no arquivo");
            Goal g = new Goal();
            g.setUser(user);
            g.setTitle(d.title());
            g.setDescription(d.description());
            g.setEmoji(d.emoji());
            g.setDeadline(d.deadline());
            g.setAchievedOn(d.achievedOn());
            g.setPosition(d.position());
            if (d.createdAt() != null) g.setCreatedAt(d.createdAt());
            for (StepData sd : safe(d.steps())) {
                check(sd.title() != null, "Subtópico de meta inválido no arquivo");
                GoalStep s = new GoalStep(g, sd.title());
                s.setDone(sd.done());
                s.setPosition(sd.position());
                g.getSteps().add(s);
            }
            em.persist(g);
        }

        for (NoteData d : safe(file.notes())) {
            check(d.title() != null, "Ideia inválida no arquivo");
            Note n = new Note();
            n.setUser(user);
            n.setTitle(d.title());
            n.setDescription(d.description());
            n.setEmoji(d.emoji());
            n.setDate(d.date());
            n.setDoneOn(d.doneOn());
            n.setPosition(d.position());
            if (d.createdAt() != null) n.setCreatedAt(d.createdAt());
            em.persist(n);
        }

        // Força as restrições do banco a serem verificadas aqui, dentro da transação.
        em.flush();
    }

    private void deleteAll(User user) {
        bulk("delete from SubtaskCompletion c where c.subtask.id in "
                + "(select s.id from Subtask s where s.task.user = :u)", user);
        bulk("delete from TaskCompletion c where c.task.id in (select t.id from Task t where t.user = :u)", user);
        list("select t from Task t where t.user = :u", Task.class, user).forEach(em::remove);
        list("select g from Goal g where g.user = :u", Goal.class, user).forEach(em::remove);
        em.flush();

        bulk("delete from Tag t where t.user = :u", user);
        bulk("delete from RecurringPayment p where p.recurring.id in "
                + "(select r.id from RecurringTransaction r where r.user = :u)", user);
        bulk("delete from RecurringTransaction r where r.user = :u", user);
        bulk("delete from Transaction t where t.user = :u", user);
        bulk("delete from FinanceCategory c where c.user = :u", user);
        bulk("delete from StudySession s where s.user = :u", user);
        bulk("delete from Subject s where s.user = :u", user);
        bulk("delete from Note n where n.user = :u", user);
    }

    // ---------------------------------------------------------------- utilidades

    private <T> List<T> list(String jpql, Class<T> type, User user) {
        return em.createQuery(jpql, type).setParameter("u", user).getResultList();
    }

    private void bulk(String jpql, User user) {
        em.createQuery(jpql).setParameter("u", user).executeUpdate();
    }

    private static <T> List<T> safe(List<T> list) {
        return list != null ? list : List.of();
    }

    private static void check(boolean ok, String message) {
        if (!ok) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
