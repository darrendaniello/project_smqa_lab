import { HttpStatus, NotFoundException, BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';

describe('TransactionsController - Unit Testing', () => {
  let controller: TransactionsController;

  const mockTransactionsService = {
    purchase: jest.fn(),
    getTransactionsByUserId: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TransactionsController],
      providers: [{ provide: TransactionsService, useValue: mockTransactionsService }],
    }).compile();

    controller = module.get<TransactionsController>(TransactionsController);
  });

it('should return transaction data and keyCode on successful purchase', async () => {
    const expectedResponse = {
      transactionId: 1,
      game: 'Cyber Odyssey',
      key: 'CYBER-KEY-001',
    };
    mockTransactionsService.purchase.mockResolvedValue(expectedResponse);

    const response = await controller.purchaseGame({ userId: 1, gameId: 1 });

    expect(response).toEqual(expectedResponse);
    expect(response.key).toBe('CYBER-KEY-001');
    expect(mockTransactionsService.purchase).toHaveBeenCalledWith({ userId: 1, gameId: 1 });
  });

  it('should throw BadRequestException (400) when out of stock', async () => {
    mockTransactionsService.purchase.mockRejectedValue(
      new BadRequestException('No available game keys remaining for this game'),
    );

    await expect(controller.purchaseGame({ userId: 1, gameId: 2 })).rejects.toMatchObject({
      status: HttpStatus.BAD_REQUEST,
    });
  });

  it('should throw NotFoundException (404) when game is not found', async () => {
    mockTransactionsService.purchase.mockRejectedValue(
      new NotFoundException('Game with ID 999 not found'),
    );

    await expect(controller.purchaseGame({ userId: 1, gameId: 999 })).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
    });
  });
});