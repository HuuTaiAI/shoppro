const now = new Date().toISOString()
const N = (kind: string, prefix: string, next = 1, len = 6) => ({ id: 'n_' + kind, kind, prefix, len, next, suffix: '', group: 'voucher' })
const D = (kind: string, prefix: string, next = 1, len = 6) => ({ ...N(kind, prefix, next, len), group: 'dict' })

export const seed: Record<string, any> = {
  numbering: [
    N('Đơn nháp', '#', 1), N('Lệnh điều chuyển', 'LDC'), N('Đơn hàng', 'ĐH', 3), N('Nhập kho', 'NK', 3),
    N('Nhập kho trả hàng/hoàn hàng', 'NK-TH'), N('Xuất kho', 'XK', 3), N('Chuyển kho', 'CK'), N('Kiểm kê kho', 'KK'),
    N('Phiếu thu tiền', 'PT', 3), N('Phiếu chi tiền', 'PC', 2), N('Chuyển quỹ nội bộ', 'CQNB'), N('Kiểm kê quỹ', 'KKQ'),
    N('Chi phí', 'CP'), N('Bù trừ công nợ', 'BTCN'), N('Phiếu đối soát đơn hàng', 'PDS'), N('Đặt hàng', 'DH'), N('Báo hàng', 'BH'),
    N('Đối soát vận chuyển', 'DSVC'), N('Tờ khai thuế', 'TK'),
    D('Hàng hóa', 'HH', 6), D('Nhóm hàng hóa', 'NHH', 3), D('Nhóm khách hàng', 'NKH', 2), D('Nhóm nhà cung cấp', 'NNCC', 2),
    D('Khách hàng', 'KH', 4), D('Nhân viên', 'NV', 3), D('Nhà cung cấp', 'NCC', 3), D('Đối tác vận chuyển', 'DTVC', 1), D('Kho', 'KHO', 2), D('Vị trí lưu kho', 'VT', 1),
  ],
  settings: {
    shopName: 'Cửa hàng của tôi', shopCode: 'CH01', phone: '0900000000', address: 'Hà Nội', taxCode: '', idCard: '', industry: 'Bán lẻ tổng hợp',
    warnOverStock: true, warnMinStock: false, costByWarehouse: false, updateReturnCost: true,
    manageLot: false, multiBarcode: false, scanAddNew: true, defaultUnitOnScan: false,
    allowReturnPromo: false, quickReturn: true, allowNoPayment: false, autoCloseAfterPay: true, allowDraft: true, printTemp: true,
    warnBelowCost: true, costMethod: 'avg', showCostOnPick: false, requirePhone: false, roundUnitPrice: false,
    reconcileMode: 'detail', currency: 'VND', currencySymbol: 'đ', symbolPos: 'after', readZeroTen: 'linh', readZeroThousand: 'không trăm', readEven: false,
    thousandSep: '.', decimalSep: ',', qtyDecimals: 0, priceDecimals: 0, rateDecimals: 2,
    vatMethod: 'direct', vatChannels: ['Bán tại cửa hàng'], reduceVat: false, shipFeeTaxSocial: false, shipFeeTaxEcom: false,
    hideDesk: false,
  },
  unit: [
    { id: 'u1', name: 'Cái', desc: '', status: 'active' }, { id: 'u2', name: 'Chiếc', desc: '', status: 'active' },
    { id: 'u3', name: 'Hộp', desc: '', status: 'active' }, { id: 'u4', name: 'Kg', desc: 'Kilogram', status: 'active' }, { id: 'u5', name: 'Thùng', desc: '', status: 'active' },
  ],
  brand: [{ id: 'b1', name: 'Không thương hiệu', status: 'active' }],
  itemCategory: [
    { id: 'c1', code: 'NHH000001', name: 'Đồ uống', desc: '', status: 'active' },
    { id: 'c2', code: 'NHH000002', name: 'Thực phẩm khô', desc: '', status: 'active' },
  ],
  warehouse: [{ id: 'w1', code: 'KHO000001', name: 'Kho cửa hàng', type: 'Kho hàng hóa', address: '', status: 'active' }],
  stockLocation: [],
  pricePolicy: [],
  attribute: [{ id: 'a1', name: 'Màu sắc', values: 'Đỏ, Xanh, Trắng' }, { id: 'a2', name: 'Kích thước', values: 'S, M, L, XL' }],
  item: [
    { id: 'i1', code: 'HH000001', name: 'Nước suối 500ml', price: 5000, cost: 3500, unitId: 'u2', type: 'Hàng hóa thường', categoryId: 'c1', status: 'active', barcode: '8930000000011', minStock: 10, vat: 1, pit: 0.5 },
    { id: 'i2', code: 'HH000002', name: 'Trà xanh chai', price: 10000, cost: 7000, unitId: 'u2', type: 'Hàng hóa thường', categoryId: 'c1', status: 'active', barcode: '8930000000028', minStock: 10, vat: 1, pit: 0.5 },
    { id: 'i3', code: 'HH000003', name: 'Mì gói', price: 4000, cost: 3000, unitId: 'u1', type: 'Hàng hóa thường', categoryId: 'c2', status: 'active', barcode: '8930000000035', minStock: 20, vat: 1, pit: 0.5 },
    { id: 'i4', code: 'HH000004', name: 'Bánh quy hộp', price: 45000, cost: 32000, unitId: 'u3', type: 'Hàng hóa thường', categoryId: 'c2', status: 'active', barcode: '8930000000042', minStock: 5, vat: 1, pit: 0.5 },
    { id: 'i5', code: 'CKTM', name: 'Chiết khấu thương mại', price: 0, unitId: '', type: 'Hàng hóa dịch vụ', status: 'active', system: true },
  ],
  stockMove: [
    { id: 'sm1', date: now, itemId: 'i1', warehouseId: 'w1', qty: 100, cost: 3500, ref: 'Tồn đầu kỳ', kind: 'opening' },
    { id: 'sm2', date: now, itemId: 'i2', warehouseId: 'w1', qty: 50, cost: 7000, ref: 'Tồn đầu kỳ', kind: 'opening' },
    { id: 'sm3', date: now, itemId: 'i3', warehouseId: 'w1', qty: 200, cost: 3000, ref: 'Tồn đầu kỳ', kind: 'opening' },
    { id: 'sm4', date: now, itemId: 'i4', warehouseId: 'w1', qty: 3, cost: 32000, ref: 'Tồn đầu kỳ', kind: 'opening' },
  ],
  customerCategory: [{ id: 'cc1', code: 'NKH000001', name: 'Khách lẻ', desc: '', status: 'active' }],
  customer: [
    { id: 'k1', code: 'KH000001', name: 'Nguyễn Văn An', phone: '0912000001', gender: 'Nam', birthday: '', tags: '', status: 'active', source: 'Bán tại cửa hàng', categoryId: 'cc1' },
    { id: 'k2', code: 'KH000002', name: 'Trần Thị Bình', phone: '0912000002', gender: 'Nữ', birthday: '', tags: 'VIP', status: 'active', source: 'Bán tại cửa hàng', categoryId: 'cc1' },
    { id: 'k3', code: 'KH000003', name: 'Khách lẻ', phone: '', gender: '', status: 'active', source: 'Hệ thống' },
  ],
  vendorCategory: [{ id: 'vc1', code: 'NNCC000001', name: 'Nhà phân phối', desc: '', status: 'active' }],
  vendor: [
    { id: 'v1', code: 'NCC000001', name: 'Công ty TNHH Phân phối A', phone: '0243000001', status: 'active', categoryId: 'vc1', taxCode: '' },
    { id: 'v2', code: 'NCC000002', name: 'Đại lý B', phone: '0243000002', status: 'active', categoryId: 'vc1', taxCode: '' },
  ],
  title: [{ id: 't1', name: 'Quản lý', status: 'active' }, { id: 't2', name: 'Nhân viên bán hàng', status: 'active' }, { id: 't3', name: 'Thu ngân', status: 'active' }],
  employee: [
    { id: 'e1', code: 'NV000001', name: 'Quản trị', phone: '0900000000', working: 'Đang làm việc', status: 'active', titleId: 't1' },
    { id: 'e2', code: 'NV000002', name: 'Thu ngân 1', phone: '0900000001', working: 'Đang làm việc', status: 'active', titleId: 't3' },
  ],
  budgetItem: [
    { id: 'bi1', name: 'Thu tiền bán hàng', desc: '', type: 'Thu', status: 'active' },
    { id: 'bi2', name: 'Thu khác', desc: '', type: 'Thu', status: 'active' },
    { id: 'bi3', name: 'Chi trả nhà cung cấp', desc: '', type: 'Chi', status: 'active' },
    { id: 'bi4', name: 'Chi phí mặt bằng', desc: '', type: 'Chi', status: 'active' },
    { id: 'bi5', name: 'Chi lương nhân viên', desc: '', type: 'Chi', status: 'active' },
    { id: 'bi6', name: 'Chi khác', desc: '', type: 'Chi', status: 'active' },
  ],
  branch: [{ id: 'br1', code: 'CH01', name: 'Cửa hàng chính', address: '', status: 'active' }],
  shippingPartner: [{ id: 'sp1', code: 'DTGHTUGIAO', name: 'Tự giao', account: '', kind: 'Tự thêm', status: 'active' }],
  orderSource: [{ id: 'os1', name: 'Điện thoại', desc: '', status: 'active' }, { id: 'os2', name: 'Website', desc: '', status: 'active' }],
  roles: [
    { id: 'r1', name: 'Quản trị hệ thống', desc: 'Toàn quyền với tất cả tính năng trên phần mềm', users: ['e1'] },
    { id: 'r2', name: 'Quản lý cửa hàng', desc: 'Toàn quyền quản trị cửa hàng', users: [] },
    { id: 'r3', name: 'Nhân viên bán hàng', desc: 'Chăm sóc, tư vấn hỗ trợ khách hàng', users: [] },
    { id: 'r4', name: 'Nhân viên kho', desc: 'Theo dõi đơn hàng, xử lý các nghiệp vụ liên quan đến kho hàng', users: [] },
    { id: 'r5', name: 'Thu ngân', desc: 'Thu ngân tại cửa hàng', users: ['e2'] },
  ],
  order: [], payment: [], inward: [], outward: [], transfer: [], audit: [], cashAudit: [], shipReconcile: [],
  puOrder: [], puRequest: [], invoice: [], purchaseInvoice: [], taxDeclaration: [], otherOrder: [], returns: [],
  coupon: [], voucher: [], pointPolicy: [], pointExchange: [], rankPolicy: [], campaign: [], messageTemplate: [],
  openingDebt: [], auditLog: [], deletedOrders: [], itemHistory: [], notifications: [
    { id: 'no1', time: now, text: 'Chào mừng anh đến với phần mềm quản lý bán hàng.' },
  ],
}
