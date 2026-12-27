const mockUserWhere = jest.fn();
const mockPriceAlertWhere = jest.fn();
const mockNotificationChannelWhere = jest.fn();
const mockProductWhere = jest.fn();
const mockCompare = jest.fn();
const mockHash = jest.fn();

jest.mock('../src/config/db', () => ({
  orm: {
    public: {
      User: { where: (...args) => mockUserWhere(...args) },
      PriceAlert: { where: (...args) => mockPriceAlertWhere(...args) },
      NotificationChannel: { where: (...args) => mockNotificationChannelWhere(...args) },
      Product: { where: (...args) => mockProductWhere(...args) },
    },
  },
}));

jest.mock('bcrypt', () => ({
  compare: (...args) => mockCompare(...args),
  hash: (...args) => mockHash(...args),
}));

const { getMe, changePassword, deleteMe } = require('../src/controllers/auth');

function makeRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('auth profile endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('getMe returns user profile and alert/channel counts', async () => {
    mockUserWhere.mockReturnValue({
      first: async () => ({ id: 5, email: 'user@example.com', createdAt: '2026-10-01T00:00:00Z' }),
    });
    mockPriceAlertWhere.mockReturnValue({
      all: async () => [{ productId: 1 }, { productId: 2 }],
    });
    mockNotificationChannelWhere.mockReturnValue({
      all: async () => [{ id: 9 }],
    });

    const res = makeRes();
    await getMe({ user: { userId: 5 } }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      id: 5,
      email: 'user@example.com',
      isAdmin: false,
      createdAt: '2026-10-01T00:00:00Z',
      trackedCount: 2,
      channelCount: 1,
    });
  });

  test('changePassword validates current password and hashes new password', async () => {
    const mockUpdate = jest.fn().mockResolvedValue({});
    mockUserWhere.mockReturnValue({
      first: async () => ({ id: 5, password: 'hashed_old' }),
      update: mockUpdate,
    });
    mockCompare.mockResolvedValue(true);
    mockHash.mockResolvedValue('hashed_new');

    const res = makeRes();
    await changePassword(
      { user: { userId: 5 }, body: { currentPassword: 'old123', newPassword: 'new456' } },
      res
    );

    expect(res.statusCode).toBe(200);
    expect(mockHash).toHaveBeenCalledWith('new456', 10);
    expect(mockUpdate).toHaveBeenCalledWith({ password: 'hashed_new' });
  });

  test('changePassword rejects wrong current password', async () => {
    mockUserWhere.mockReturnValue({
      first: async () => ({ id: 5, password: 'hashed_old' }),
    });
    mockCompare.mockResolvedValue(false);

    const res = makeRes();
    await changePassword(
      { user: { userId: 5 }, body: { currentPassword: 'wrong', newPassword: 'new456' } },
      res
    );

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/incorrect/i);
  });

  test('deleteMe deletes user alerts, orphaned products, and user account', async () => {
    const mockUserDelete = jest.fn().mockResolvedValue(1);
    const mockAlertDelete = jest.fn().mockResolvedValue(1);
    const mockProdDelete = jest.fn().mockResolvedValue(1);

    mockUserWhere.mockReturnValue({
      first: async () => ({ id: 5, password: 'hashed_pw' }),
      delete: mockUserDelete,
    });
    mockCompare.mockResolvedValue(true);
    mockPriceAlertWhere
      .mockReturnValueOnce({ all: async () => [{ productId: 10 }, { productId: 11 }] })
      .mockReturnValueOnce({ delete: mockAlertDelete })
      .mockReturnValueOnce({ all: async () => [] })
      .mockReturnValueOnce({ all: async () => [{ userId: 9, productId: 11 }] });
    mockProductWhere.mockReturnValue({ delete: mockProdDelete });

    const res = makeRes();
    await deleteMe({ user: { userId: 5 }, body: { password: 'secret' } }, res);

    expect(res.statusCode).toBe(200);
    expect(mockAlertDelete).toHaveBeenCalledTimes(1);
    expect(mockProdDelete).toHaveBeenCalledTimes(1);
    expect(mockUserDelete).toHaveBeenCalledTimes(1);
  });
});
