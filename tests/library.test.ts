import { describe, it, expect } from 'vitest';
import { mock } from 'vitest-mock-extended';
import { LibraryService } from '../src/lib/library';
import type { Book, Loan, Member } from '../src/lib/domain';
import type { LibraryRepository } from '../src/lib/ports';

const today = new Date('2025-06-10T10:00:00Z');

const makeMember = (overrides: Partial<Member> = {}): Member => ({
  id: 'm1',
  name: 'Alice',
  type: 'student',
  ...overrides,
});

const makeBook = (overrides: Partial<Book> = {}): Book => ({
  id: 'b1',
  title: 'Clean Code',
  status: 'available',
  ...overrides,
});

describe('LibraryService', () => {
  describe('metodo borrowBook', () => {
    // Ótimo teste, ele verifica o caminho feliz do empréstimo
    it('permite student emprestar livro disponível', () => {
      // Arrange: Configura o ambiente de teste
      const repo = mock<LibraryRepository>();
      repo.findMemberById.mockReturnValue(makeMember());
      repo.findBookById.mockReturnValue(makeBook());
      repo.findActiveLoansByMemberId.mockReturnValue([]);
      const service = new LibraryService(repo);

      // Act: Executa a ação que queremos testar
      const result = service.borrowBook('m1', 'b1', today);

      // Assert: Verifica se o resultado é o esperado
      expect(result.success).toBe(true);
      expect(result.loan?.memberId).toBe('m1');
      expect(result.loan?.bookId).toBe('b1');
    });

    // Ótimo teste, ele verifica se o serviço bloqueia o empréstimo quando o livro já está emprestado.
    it('bloqueia empréstimo quando livro está borrowed', () => {
      const repo = mock<LibraryRepository>();
      repo.findMemberById.mockReturnValue(makeMember({ id: 'm2', name: 'Bob' }));
      repo.findBookById.mockReturnValue(makeBook({ status: 'borrowed' }));
      const service = new LibraryService(repo);

      const result = service.borrowBook('m2', 'b1', today);

      expect(result.success).toBe(false);
      expect(result.reason).toBe('BOOK_NOT_AVAILABLE');
    });

    // O 'retorna algo' o que seria algo? eu removi e em seguida criei um teste que verifica se as propriedades do resultado são as esperadas, o que é mais ideal do que apenas verificar se é algo, pois poderia ser um objeto vazio e o teste passaria, o que não é ideal. Irei comentar, apenas para não perder o código, mas ele deveria ser deletado.
    // it('retorna algo ao emprestar', () => {
    //   const repo = mock<LibraryRepository>();
    //   repo.findMemberById.mockReturnValue(makeMember());
    //   repo.findBookById.mockReturnValue(makeBook());
    //   repo.findActiveLoansByMemberId.mockReturnValue([]);
    //   const service = new LibraryService(repo);
    //
    //  const result = service.borrowBook('m1', 'b1', today);
    //
    //  expect(result).toBeDefined();
    // });

    // Continuidade do teste anterior.
    it('retorna um objeto com propriedades válidas ao emprestar', () => {
      const repo = mock<LibraryRepository>();
      repo.findMemberById.mockReturnValue(makeMember());
      repo.findBookById.mockReturnValue(makeBook());
      repo.findActiveLoansByMemberId.mockReturnValue([]);
      const service = new LibraryService(repo);

      const result = service.borrowBook('m1', 'b1', today);

      expect(result.success).toBe(true);
      expect(result.loan).not.toBeNull();
    });

    // Seguindo o REQUIREMENTS.md o professor pode emprestar até 5 livros e o student até 3.
    // Para corrigir ele irei adicionar mais 2 empréstimos ativos para o professor, totalizando 5.
    it('professor pode emprestar até 5 livros', () => {
      const prof = makeMember({ id: 'p1', type: 'professor' });
      const activeLoans: Loan[] = [
        { memberId: 'p1', bookId: 'b1', borrowedAt: today, dueAt: new Date('2025-06-24T10:00:00Z'), returnedAt: null },
        { memberId: 'p1', bookId: 'b2', borrowedAt: today, dueAt: new Date('2025-06-24T10:00:00Z'), returnedAt: null },
        { memberId: 'p1', bookId: 'b3', borrowedAt: today, dueAt: new Date('2025-06-24T10:00:00Z'), returnedAt: null },
        { memberId: 'p1', bookId: 'b4', borrowedAt: today, dueAt: new Date('2025-06-24T10:00:00Z'), returnedAt: null },
        { memberId: 'p1', bookId: 'b5', borrowedAt: today, dueAt: new Date('2025-06-24T10:00:00Z'), returnedAt: null },
      ];
      const repo = mock<LibraryRepository>();
      repo.findMemberById.mockReturnValue(prof);
      repo.findBookById.mockReturnValue(makeBook({ id: 'b6' }));
      repo.findActiveLoansByMemberId.mockReturnValue(activeLoans);
      const service = new LibraryService(repo);

      const result = service.borrowBook('p1', 'b4', today);

      expect(result.success).toBe(false);
      expect(result.reason).toBe('LIMIT_REACHED');
    });

    it('borrowBook não lança erro com inputs válidos', () => {
      const repo = mock<LibraryRepository>();
      repo.findMemberById.mockReturnValue(makeMember());
      repo.findBookById.mockReturnValue(makeBook());
      repo.findActiveLoansByMemberId.mockReturnValue([]);
      const service = new LibraryService(repo);

      expect(() => service.borrowBook('m1', 'b1', today)).not.toThrow();
    });

    // Adicionei esse teste para verificar se o serviço bloqueia o empréstimo quando o membro não existe, que está em REQUIREMENTS.md e que não estava sendo testado.
    it('bloqueia empréstimo quando membro não existe', () => {
      const repo = mock<LibraryRepository>();
      repo.findMemberById.mockReturnValue(null);
      const service = new LibraryService(repo);

      const result = service.borrowBook('m999', 'b1', today);

      expect(result.success).toBe(false);
      expect(result.reason).toBe('MEMBER_NOT_FOUND');
    });

    // Adicionei esse teste para verificar se o serviço bloqueia o empréstimo quando o livro não existe, que está em REQUIREMENTS.md e que não estava sendo testado.
    it('bloqueia empréstimo quando livro não existe', () => {
      const repo = mock<LibraryRepository>();
      repo.findMemberById.mockReturnValue(makeMember());
      repo.findBookById.mockReturnValue(null);
      const service = new LibraryService(repo);

      const result = service.borrowBook('m1', 'b999', today);

      expect(result.success).toBe(false);
      expect(result.reason).toBe('BOOK_NOT_FOUND');
    });

    // Semelhante ao teste do professor, o student pode emprestar até 3 livros isso não era testado, então eu adicionei esse teste.
    it('student não pode emprestar mais de 3 livros', () => {
      const activeLoans: Loan[] = [
        { memberId: 'm1', bookId: 'b1', borrowedAt: today, dueAt: new Date('2025-06-17T10:00:00Z'), returnedAt: null },
        { memberId: 'm1', bookId: 'b2', borrowedAt: today, dueAt: new Date('2025-06-17T10:00:00Z'), returnedAt: null },
        { memberId: 'm1', bookId: 'b3', borrowedAt: today, dueAt: new Date('2025-06-17T10:00:00Z'), returnedAt: null },
      ];
      const repo = mock<LibraryRepository>();
      repo.findMemberById.mockReturnValue(makeMember());
      repo.findBookById.mockReturnValue(makeBook({ id: 'b4' }));
      repo.findActiveLoansByMemberId.mockReturnValue(activeLoans);
      const service = new LibraryService(repo);

      const result = service.borrowBook('m1', 'b4', today);

      expect(result.success).toBe(false);
      expect(result.reason).toBe('LIMIT_REACHED');
    });

    // Adicionei esse teste para verificar se o serviço bloqueia o empréstimo quando o membro tem um loan em atraso, que está em REQUIREMENTS.md e que não estava sendo testado.
    it('bloqueia empréstimo quando membro tem loan em atraso', () => {
      const overdueLoans: Loan[] = [
        {
          memberId: 'm1',
          bookId: 'b1',
          borrowedAt: new Date('2025-06-01T10:00:00Z'),
          dueAt: new Date('2025-06-08T10:00:00Z'), // venceu antes de today (2025-06-10)
          returnedAt: null,
        },
      ];
      const repo = mock<LibraryRepository>();
      repo.findMemberById.mockReturnValue(makeMember());
      repo.findBookById.mockReturnValue(makeBook({ id: 'b2' }));
      repo.findActiveLoansByMemberId.mockReturnValue(overdueLoans);
      const service = new LibraryService(repo);

      const result = service.borrowBook('m1', 'b2', today);

      expect(result.success).toBe(false);
      expect(result.reason).toBe('HAS_OVERDUE');
    });
  });

  describe('metodo returnBook', () => {
    // Ótimo teste, ele verifica o caminho feliz da devolução, com a multa de 2 dias de atraso para o student, que é de 200 centavos por dia, totalizando 400 centavos.
    it('calcula multa de 2 dias atrasado para student', () => {
      const loan: Loan = {
        memberId: 'm1',
        bookId: 'b1',
        borrowedAt: new Date('2025-06-01T10:00:00Z'),
        dueAt: new Date('2025-06-08T10:00:00Z'),
        returnedAt: null,
      };
      const repo = mock<LibraryRepository>();
      repo.findActiveLoanByBookId.mockReturnValue(loan);
      repo.findBookById.mockReturnValue(makeBook());
      const service = new LibraryService(repo);

      const result = service.returnBook(
        'm1',
        'b1',
        new Date('2025-06-10T10:00:00Z'),
      );

      expect(result.success).toBe(true);
      expect(result.daysLate).toBe(2);
      expect(result.feeInCents).toBe(400);
    });

    // Isso não faz sentido, está mockando o próprio método que queremos testar. Logo, eu irei retirar esse teste, pois ele não tem valor algum. Irei comentar, apenas para não perder o código, mas ele deveria ser deletado.
    // it('returnBook calcula multa', () => {
    //  const service = mock<LibraryService>();
    //  service.returnBook.mockReturnValue({
    //    success: true,
    //    feeInCents: 999,
    //    daysLate: 5,
    //  });
    //
    //  expect(service.returnBook('m1', 'b1', today).feeInCents).toBe(999);
    //  });

    // De acordo com o REQUIREMENTS.md, a multa para o student é de 200 centavos por dia nos primeiros 3 dias e depois 500 centavos por dia. Então, para 5 dias de atraso, a multa seria:
    // 1 * 200 = 200
    // 2 * 200 = 400
    // 3 * 200 = 600
    // 3 * 200 + 1 * 500 = 1100
    // 3 * 200 + 2 * 500 = 1600
    // O valor esperado no Assert estava errado, então eu corrigi para 1600, que é o valor correto de acordo com o REQUIREMENTS.md.
    it('calcula multa de 5 dias atrasado', () => {
      const loan: Loan = {
        memberId: 'm1',
        bookId: 'b1',
        borrowedAt: new Date('2025-06-01T10:00:00Z'),
        dueAt: new Date('2025-06-08T10:00:00Z'),
        returnedAt: null,
      };
      const repo = mock<LibraryRepository>();
      repo.findActiveLoanByBookId.mockReturnValue(loan);
      repo.findBookById.mockReturnValue(makeBook());
      const service = new LibraryService(repo);

      const result = service.returnBook(
        'm1',
        'b1',
        new Date('2025-06-13T10:00:00Z'),
      );

      expect(result.feeInCents).toBe(1600);
    });

    // Adicionei esse teste para verificar se a devolução no prazo não gera multa, que é um cenário feliz e que não estava sendo testado.
    it('devolução no prazo não gera multa', () => {
      const loan: Loan = {
        memberId: 'm1',
        bookId: 'b1',
        borrowedAt: new Date('2025-06-03T10:00:00Z'),
        dueAt: new Date('2025-06-10T10:00:00Z'),
        returnedAt: null,
      };
      const repo = mock<LibraryRepository>();
      repo.findActiveLoanByBookId.mockReturnValue(loan);
      repo.findBookById.mockReturnValue(makeBook());
      const service = new LibraryService(repo);

      const result = service.returnBook('m1', 'b1', today);

      expect(result.success).toBe(true);
      expect(result.daysLate).toBe(0);
      expect(result.feeInCents).toBe(0);
    });

    // Adicionei esse teste para verificar se o serviço bloqueia a devolução quando o membro que está tentando devolver não é o mesmo que tomou o livro emprestado, que está em REQUIREMENTS.md e que não estava sendo testado.
    it('returnBook falha quando membro não é o tomador do livro', () => {
      const loanDeOutroMembro: Loan = {
        memberId: 'm2', // livro está com m2, não m1
        bookId: 'b1',
        borrowedAt: new Date('2025-06-01T10:00:00Z'),
        dueAt: new Date('2025-06-08T10:00:00Z'),
        returnedAt: null,
      };
      const repo = mock<LibraryRepository>();
      repo.findActiveLoanByBookId.mockReturnValue(loanDeOutroMembro);
      repo.findBookById.mockReturnValue(makeBook());
      const service = new LibraryService(repo);

      const result = service.returnBook('m1', 'b1', today);

      expect(result.success).toBe(false);
      expect(result.reason).toBe('NOT_BORROWER');
    });

    // Adicionei esse teste para verificar se o serviço bloqueia a devolução quando não há um empréstimo ativo para o livro, que está em REQUIREMENTS.md e que não estava sendo testado.
    it('returnBook falha quando não há loan ativo para o livro', () => {
      const repo = mock<LibraryRepository>();
      repo.findActiveLoanByBookId.mockReturnValue(null);
      repo.findBookById.mockReturnValue(makeBook({ status: 'available' }));
      const service = new LibraryService(repo);

      const result = service.returnBook('m1', 'b1', today);

      expect(result.success).toBe(false);
      expect(result.reason).toBe('LOAN_NOT_FOUND');
    });
  });

  describe('metodo getMemberStatus', () => {
    // Eu removi esse teste e em seguida criei um teste que verifica se as propriedades do status do membro são as esperadas, o que é mais ideal do que apenas verificar se é algo, pois poderia ser um objeto vazio e o teste passaria, o que não é ideal. Irei comentar, apenas para não perder o código, mas ele deveria ser deletado.
    // it('getMemberStatus retorna um objeto com propriedades válidas', () => {
    //   const repo = mock<LibraryRepository>();
    //   repo.findMemberById.mockReturnValue(makeMember());
    //   repo.findActiveLoansByMemberId.mockReturnValue([]);
    //   const service = new LibraryService(repo);
    //
    //  const status = service.getMemberStatus('m1', today);
    //
    //  expect(typeof status).toBe('object');
    // });

    // Continuidade do teste anterior.
    it('getMemberStatus retorna status correto para membro sem empréstimos ativos', () => {
      const repo = mock<LibraryRepository>();
      repo.findMemberById.mockReturnValue(makeMember());
      repo.findActiveLoansByMemberId.mockReturnValue([]);
      const service = new LibraryService(repo);

      const status = service.getMemberStatus('m1', today);

      expect(status.activeLoans).toBe(0);
      expect(status.canBorrow).toBe(true);
    });

    // Eu deletaria esse teste, pois ele não tem valor algum. O teste anterior já verifica se o canBorrow é true, o que já garante que ele é booleano. O teste anterior trabalha com propriedades validas.
    // it('canBorrow é booleano', () => {
    //   const repo = mock<LibraryRepository>();
    //   repo.findMemberById.mockReturnValue(makeMember());
    //   repo.findActiveLoansByMemberId.mockReturnValue([]);
    //   const service = new LibraryService(repo);
    //
    //  const status = service.getMemberStatus('m1', today);
    //
    //  expect(typeof status.canBorrow).toBe('boolean');
    //});

    // Eu retirei o: "const status = service.getMemberStatus('m999', today);" ele estourava erro de "MEMBER_NOT_FOUND" e o expect não era alcançado, logo o teste passava mesmo que o serviço não estivesse lançando o erro, o que não é ideal.
    it('getMemberStatus para membro inexistente', () => {
      const repo = mock<LibraryRepository>();
      repo.findMemberById.mockReturnValue(null);
      const service = new LibraryService(repo);

      expect(() => service.getMemberStatus('m999', today)).toThrow('MEMBER_NOT_FOUND');
    });
  });
});
