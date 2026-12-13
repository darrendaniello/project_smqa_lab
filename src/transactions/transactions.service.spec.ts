import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TransactionsService } from './transactions.service';
import { SqliteService } from '../database/sqlite.service';
import { UsersService } from '../users/users.service';
import { GamesService } from '../games/games.service';
import { GameKeyService } from '../game-key/game-key.service';

describe('TransactionsService - Unit Testing', () => {
  let service: TransactionsService;

  const mockSqliteService = {
    exec: jest.fn(),
    run: jest.fn(),
    get: jest.fn(),
    all: jest.fn(),
  };

  const mockUsersService = {
    findById: jest.fn(),
  };

  const mockGamesService = {
    findOne: jest.fn(),
  };

  const mockGameKeyService = {
    findAvailableKeyForGame: jest.fn(),
    markKeyAsSold: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        { provide: SqliteService, useValue: mockSqliteService },
        { provide: UsersService, useValue: mockUsersService },
        { provide: GamesService, useValue: mockGamesService },
        { provide: GameKeyService, useValue: mockGameKeyService },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
  });

  describe('Successful Purchase Workflow', () => {
    it('should return transactionId, game, and keyCode, and mark the key as SOLD', async () => {
      const payload = { userId: 1, gameId: 10 };
      const mockGame = {
        id: 10,
        name: 'Cyber Odyssey',
        description: 'Action RPG',
        price: 250000,
        availableStock: 1,
      };
      const mockKey = {
        id: 101,
        game_id: 10,
        key_code: 'CYBER-2026-ABCD-1234',
        status: 'AVAILABLE',
      };

      mockUsersService.findById.mockResolvedValue({
        id: 1,
        username: 'player_one',
        role: 'USER',
      });
      mockGamesService.findOne.mockResolvedValue(mockGame);
      mockSqliteService.exec.mockResolvedValue(undefined);
      mockGameKeyService.findAvailableKeyForGame.mockResolvedValue(mockKey);
      mockSqliteService.run.mockResolvedValue({ lastID: 55 });
      mockGameKeyService.markKeyAsSold.mockResolvedValue(undefined);

      const result = await service.purchase(payload);

      expect(result).toEqual({
        transactionId: 55,
        game: 'Cyber Odyssey',
        key: 'CYBER-2026-ABCD-1234',
      });
      expect(result.key).toBeDefined();
      expect(mockSqliteService.exec).toHaveBeenCalledWith('BEGIN TRANSACTION');
      expect(mockSqliteService.run).toHaveBeenCalledWith(
        'INSERT INTO transactions (user_id, game_id, game_key_id, price, created_at) VALUES (?, ?, ?, ?, ?)',
        [1, 10, 101, 250000, expect.any(String)],
      );
      expect(mockGameKeyService.markKeyAsSold).toHaveBeenCalledWith(101);
      expect(mockSqliteService.exec).toHaveBeenCalledWith('COMMIT');
    });
  });

  describe('Out of Stock Validation', () => {
    it('should throw BadRequestException (400) and not insert into transactions when no AVAILABLE key exists', async () => {
      const payload = { userId: 1, gameId: 10 };

      mockUsersService.findById.mockResolvedValue({
        id: 1,
        username: 'player_one',
        role: 'USER',
      });
      mockGamesService.findOne.mockResolvedValue({
        id: 10,
        name: 'Cyber Odyssey',
        description: 'Action RPG',
        price: 250000,
        availableStock: 0,
      });
      mockSqliteService.exec.mockResolvedValue(undefined);
      mockGameKeyService.findAvailableKeyForGame.mockResolvedValue(undefined);

      await expect(service.purchase(payload)).rejects.toThrow(BadRequestException);

      // Pastikan tidak ada INSERT ke tabel transactions maupun update status key ke SOLD
      const insertCalls = mockSqliteService.run.mock.calls.filter(([sql]) =>
        String(sql).includes('INSERT INTO transactions'),
      );
      expect(insertCalls).toHaveLength(0);
      expect(mockGameKeyService.markKeyAsSold).not.toHaveBeenCalled();
      expect(mockSqliteService.exec).toHaveBeenCalledWith('ROLLBACK');
    });
  });

  describe('Not Found Game', () => {
    it('should propagate NotFoundException (404) when the requested game does not exist', async () => {
      const payload = { userId: 1, gameId: 9999 };

      mockUsersService.findById.mockResolvedValue({
        id: 1,
        username: 'player_one',
        role: 'USER',
      });
      mockGamesService.findOne.mockRejectedValue(
        new NotFoundException('Game with ID 9999 not found'),
      );

      await expect(service.purchase(payload)).rejects.toThrow(NotFoundException);
      expect(mockGameKeyService.findAvailableKeyForGame).not.toHaveBeenCalled();
      expect(mockSqliteService.run).not.toHaveBeenCalled();
    });
  });
});