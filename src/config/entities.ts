export type FieldType = 'text' | 'number' | 'money' | 'date' | 'datetime' | 'textarea' | 'select' | 'ref' | 'checkbox' | 'status' | 'phone'
export type Field = {
  key: string; label: string; type?: FieldType; required?: boolean; options?: string[]
  ref?: string; refLabel?: string; placeholder?: string; full?: boolean; hint?: string; readonly?: boolean
}
export type Column = { key: string; label: string; type?: FieldType | 'code'; ref?: string; refLabel?: string; width?: number; align?: 'right' }
export type Entity = {
  table: string; title: string; codeKind?: string; codeField?: string
  columns: Column[]; fields: Field[]; searchKeys?: string[]; addLabel?: string; group?: string
}

const status: Field = { key: 'status', label: 'Trạng thái', type: 'status' }
const statusCol: Column = { key: 'status', label: 'Trạng thái', type: 'status' }

export const entities: Record<string, Entity> = {
  itemCategory: {
    table: 'itemCategory', title: 'Nhóm hàng hóa', codeKind: 'Nhóm hàng hóa', group: 'Hàng hóa',
    columns: [{ key: 'code', label: 'Mã nhóm hàng hóa', type: 'code' }, { key: 'name', label: 'Tên nhóm hàng hóa' }, { key: 'desc', label: 'Diễn giải' }, statusCol],
    fields: [{ key: 'code', label: 'Mã nhóm hàng hóa', placeholder: 'Tự sinh khi bỏ trống' }, { key: 'name', label: 'Tên nhóm hàng hóa', required: true }, { key: 'parentId', label: 'Thuộc nhóm', type: 'ref', ref: 'itemCategory' }, { key: 'desc', label: 'Diễn giải', type: 'textarea', full: true }, status],
  },
  warehouse: {
    table: 'warehouse', title: 'Kho', codeKind: 'Kho', group: 'Hàng hóa',
    columns: [{ key: 'code', label: 'Mã kho', type: 'code' }, { key: 'name', label: 'Tên kho' }, { key: 'type', label: 'Loại kho' }, { key: 'address', label: 'Địa chỉ' }, statusCol],
    fields: [{ key: 'code', label: 'Mã kho', placeholder: 'Tự sinh khi bỏ trống' }, { key: 'name', label: 'Tên kho', required: true }, { key: 'type', label: 'Loại kho', type: 'select', options: ['Kho hàng hóa', 'Kho hàng lỗi', 'Kho ký gửi'] }, { key: 'address', label: 'Địa chỉ', full: true }, status],
  },
  stockLocation: {
    table: 'stockLocation', title: 'Vị trí lưu kho', codeKind: 'Vị trí lưu kho', group: 'Hàng hóa',
    columns: [{ key: 'code', label: 'Mã vị trí', type: 'code' }, { key: 'name', label: 'Tên vị trí' }, { key: 'desc', label: 'Mô tả' }, statusCol],
    fields: [{ key: 'code', label: 'Mã vị trí', placeholder: 'Tự sinh khi bỏ trống' }, { key: 'name', label: 'Tên vị trí', required: true }, { key: 'warehouseId', label: 'Kho', type: 'ref', ref: 'warehouse' }, { key: 'desc', label: 'Mô tả', type: 'textarea', full: true }, status],
  },
  unit: {
    table: 'unit', title: 'Đơn vị tính', group: 'Hàng hóa',
    columns: [{ key: 'name', label: 'Đơn vị tính' }, { key: 'desc', label: 'Diễn giải' }, statusCol],
    fields: [{ key: 'name', label: 'Đơn vị tính', required: true }, { key: 'desc', label: 'Diễn giải', type: 'textarea', full: true }, status],
  },
  brand: {
    table: 'brand', title: 'Thương hiệu', group: 'Hàng hóa',
    columns: [{ key: 'name', label: 'Tên thương hiệu' }, statusCol],
    fields: [{ key: 'name', label: 'Tên thương hiệu', required: true }, status],
  },
  attribute: {
    table: 'attribute', title: 'Phân loại hàng', group: 'Hàng hóa',
    columns: [{ key: 'name', label: 'Thuộc tính' }, { key: 'values', label: 'Tên phân loại' }],
    fields: [{ key: 'name', label: 'Thuộc tính', required: true, placeholder: 'VD: Màu sắc' }, { key: 'values', label: 'Tên phân loại', full: true, placeholder: 'Các giá trị, cách nhau bởi dấu phẩy' }],
  },
  customerCategory: {
    table: 'customerCategory', title: 'Nhóm khách hàng', codeKind: 'Nhóm khách hàng', group: 'Khách hàng',
    columns: [{ key: 'code', label: 'Mã nhóm khách hàng', type: 'code' }, { key: 'name', label: 'Tên nhóm khách hàng' }, { key: 'desc', label: 'Diễn giải' }, statusCol],
    fields: [{ key: 'code', label: 'Mã nhóm khách hàng', placeholder: 'Tự sinh khi bỏ trống' }, { key: 'name', label: 'Tên nhóm khách hàng', required: true }, { key: 'desc', label: 'Diễn giải', type: 'textarea', full: true }, status],
  },
  customer: {
    table: 'customer', title: 'Khách hàng', codeKind: 'Khách hàng', group: 'Khách hàng', searchKeys: ['code', 'name', 'phone'],
    columns: [{ key: 'code', label: 'Mã khách hàng', type: 'code' }, { key: 'name', label: 'Tên khách hàng' }, { key: 'phone', label: 'Điện thoại' }, { key: 'gender', label: 'Giới tính' }, { key: 'birthday', label: 'Ngày sinh', type: 'date' }, { key: 'tags', label: 'Nhãn khách hàng' }, statusCol, { key: 'source', label: 'Nguồn' }],
    fields: [
      { key: 'code', label: 'Mã khách hàng', placeholder: 'Tự sinh khi bỏ trống' }, { key: 'name', label: 'Tên khách hàng', required: true },
      { key: 'phone', label: 'Điện thoại', type: 'phone' }, { key: 'email', label: 'Email' },
      { key: 'gender', label: 'Giới tính', type: 'select', options: ['Nam', 'Nữ', 'Khác'] }, { key: 'birthday', label: 'Ngày sinh', type: 'date' },
      { key: 'categoryId', label: 'Nhóm khách hàng', type: 'ref', ref: 'customerCategory' }, { key: 'tags', label: 'Nhãn khách hàng' },
      { key: 'taxCode', label: 'Mã số thuế' }, { key: 'idCard', label: 'Số CCCD' },
      { key: 'address', label: 'Địa chỉ', full: true }, { key: 'source', label: 'Nguồn', type: 'select', options: ['Bán tại cửa hàng', 'Nguồn khác', 'Facebook', 'Zalo', 'Shopee', 'TikTok Shop', 'Lazada', 'Nhập khẩu'] },
      { key: 'note', label: 'Ghi chú', type: 'textarea', full: true }, status,
    ],
  },
  vendorCategory: {
    table: 'vendorCategory', title: 'Nhóm nhà cung cấp', codeKind: 'Nhóm nhà cung cấp', group: 'Nhà cung cấp',
    columns: [{ key: 'code', label: 'Mã nhóm nhà cung cấp', type: 'code' }, { key: 'name', label: 'Tên nhóm nhà cung cấp' }, { key: 'desc', label: 'Diễn giải' }, statusCol],
    fields: [{ key: 'code', label: 'Mã nhóm nhà cung cấp', placeholder: 'Tự sinh khi bỏ trống' }, { key: 'name', label: 'Tên nhóm nhà cung cấp', required: true }, { key: 'desc', label: 'Diễn giải', type: 'textarea', full: true }, status],
  },
  vendor: {
    table: 'vendor', title: 'Nhà cung cấp', codeKind: 'Nhà cung cấp', group: 'Nhà cung cấp', searchKeys: ['code', 'name', 'phone'],
    columns: [{ key: 'code', label: 'Mã nhà cung cấp', type: 'code' }, { key: 'name', label: 'Tên nhà cung cấp' }, { key: 'phone', label: 'Số điện thoại' }, statusCol],
    fields: [
      { key: 'code', label: 'Mã nhà cung cấp', placeholder: 'Tự sinh khi bỏ trống' }, { key: 'name', label: 'Tên nhà cung cấp', required: true },
      { key: 'phone', label: 'Số điện thoại', type: 'phone' }, { key: 'email', label: 'Email' }, { key: 'taxCode', label: 'Mã số thuế' },
      { key: 'categoryId', label: 'Nhóm nhà cung cấp', type: 'ref', ref: 'vendorCategory' }, { key: 'address', label: 'Địa chỉ', full: true },
      { key: 'note', label: 'Ghi chú', type: 'textarea', full: true }, status,
    ],
  },
  employee: {
    table: 'employee', title: 'Nhân viên', codeKind: 'Nhân viên', group: 'Khác', searchKeys: ['code', 'name', 'phone'],
    columns: [{ key: 'code', label: 'Mã nhân viên', type: 'code' }, { key: 'name', label: 'Họ và tên' }, { key: 'phone', label: 'Số điện thoại' }, { key: 'working', label: 'Trạng thái làm việc' }, statusCol],
    fields: [
      { key: 'code', label: 'Mã nhân viên', placeholder: 'Tự sinh khi bỏ trống' }, { key: 'name', label: 'Họ và tên', required: true },
      { key: 'phone', label: 'Số điện thoại', type: 'phone' }, { key: 'email', label: 'Email' },
      { key: 'titleId', label: 'Chức danh', type: 'ref', ref: 'title' }, { key: 'branchId', label: 'Cửa hàng', type: 'ref', ref: 'branch' },
      { key: 'working', label: 'Trạng thái làm việc', type: 'select', options: ['Đang làm việc', 'Đã nghỉ việc'] }, status,
    ],
  },
  title: {
    table: 'title', title: 'Chức danh', group: 'Khác',
    columns: [{ key: 'name', label: 'Tên chức danh' }, statusCol],
    fields: [{ key: 'name', label: 'Tên chức danh', required: true }, status],
  },
  budgetItem: {
    table: 'budgetItem', title: 'Mục thu/chi', group: 'Khác',
    columns: [{ key: 'name', label: 'Tên mục thu/chi' }, { key: 'desc', label: 'Diễn giải' }, { key: 'type', label: 'Loại' }, statusCol],
    fields: [{ key: 'name', label: 'Tên mục thu/chi', required: true }, { key: 'type', label: 'Loại', type: 'select', options: ['Thu', 'Chi'], required: true }, { key: 'desc', label: 'Diễn giải', type: 'textarea', full: true }, status],
  },
  branch: {
    table: 'branch', title: 'Cơ cấu tổ chức', group: 'Khác',
    columns: [{ key: 'code', label: 'Mã cửa hàng', type: 'code' }, { key: 'name', label: 'Tên cửa hàng' }, { key: 'address', label: 'Địa chỉ' }, statusCol],
    fields: [{ key: 'code', label: 'Mã cửa hàng', required: true }, { key: 'name', label: 'Tên cửa hàng', required: true }, { key: 'address', label: 'Địa chỉ', full: true }, status],
  },
  orderSource: {
    table: 'orderSource', title: 'Nguồn đơn', group: 'Thiết lập',
    columns: [{ key: 'name', label: 'Tên nguồn đơn' }, { key: 'desc', label: 'Mô tả' }, statusCol],
    fields: [{ key: 'name', label: 'Tên nguồn đơn', required: true }, { key: 'desc', label: 'Mô tả', type: 'textarea', full: true }, status],
  },
  shippingPartner: {
    table: 'shippingPartner', title: 'Đối tác vận chuyển', codeKind: 'Đối tác vận chuyển', group: 'Thiết lập', addLabel: 'Thêm đối tác',
    columns: [{ key: 'code', label: 'Mã đối tác', type: 'code' }, { key: 'name', label: 'Tên đối tác' }, { key: 'account', label: 'Tên tài khoản/SĐT' }, { key: 'kind', label: 'Phân loại' }, statusCol],
    fields: [{ key: 'code', label: 'Mã đối tác', placeholder: 'Tự sinh khi bỏ trống' }, { key: 'name', label: 'Tên đối tác', required: true }, { key: 'account', label: 'Tên tài khoản/SĐT' }, { key: 'kind', label: 'Phân loại', type: 'select', options: ['Tự thêm', 'Kết nối'] }, status],
  },
  pricePolicy: {
    table: 'pricePolicy', title: 'Bảng giá', group: 'Hàng hóa',
    columns: [{ key: 'name', label: 'Tên bảng giá' }, { key: 'from', label: 'Ngày áp dụng', type: 'date' }, statusCol],
    fields: [
      { key: 'name', label: 'Tên bảng giá', required: true }, { key: 'from', label: 'Áp dụng từ ngày', type: 'date', required: true }, { key: 'to', label: 'Đến ngày', type: 'date' },
      { key: 'customerCategoryId', label: 'Áp dụng cho nhóm khách hàng', type: 'ref', ref: 'customerCategory' },
      { key: 'adjust', label: 'Điều chỉnh giá (%) so với giá bán', type: 'number', hint: 'Số âm để giảm giá, dương để tăng giá' }, status,
    ],
  },
}

const cskh = (table: string, title: string, columns: Column[], fields: Field[], addLabel?: string): Entity => ({ table, title, columns, fields, addLabel, group: 'CSKH' })
Object.assign(entities, {
  coupon: cskh('coupon', 'Chương trình ưu đãi',
    [{ key: 'name', label: 'Tên ưu đãi' }, { key: 'discountText', label: 'Giảm giá' }, { key: 'store', label: 'Cửa hàng áp dụng' }, { key: 'qty', label: 'Số lượng mã', type: 'number' }, { key: 'unsent', label: 'Chưa gửi', type: 'number' }, { key: 'unused', label: 'Chưa sử dụng', type: 'number' }, { key: 'used', label: 'Đã sử dụng', type: 'number' }],
    [{ key: 'name', label: 'Tên ưu đãi', required: true, full: true }, { key: 'discountType', label: 'Loại giảm giá', type: 'select', options: ['%', 'Số tiền'] }, { key: 'discountValue', label: 'Giá trị giảm', type: 'number', required: true }, { key: 'from', label: 'Từ ngày', type: 'date' }, { key: 'to', label: 'Đến ngày', type: 'date' }, { key: 'minOrder', label: 'Giá trị đơn tối thiểu', type: 'money' }, { key: 'store', label: 'Cửa hàng áp dụng' }, { key: 'codes', label: 'Danh sách mã (cách nhau dấu phẩy)', type: 'textarea', full: true }, status]),
  voucher: cskh('voucher', 'Voucher',
    [{ key: 'name', label: 'Tên chương trình' }, { key: 'from', label: 'Từ ngày', type: 'date' }, { key: 'to', label: 'Đến ngày', type: 'date' }, { key: 'value', label: 'Mệnh giá', type: 'money' }, { key: 'qty', label: 'Số lượng mã', type: 'number' }, { key: 'used', label: 'Đã sử dụng', type: 'number' }, { key: 'unused', label: 'Chưa sử dụng', type: 'number' }],
    [{ key: 'name', label: 'Tên chương trình', required: true, full: true }, { key: 'value', label: 'Mệnh giá', type: 'money', required: true }, { key: 'qty', label: 'Số lượng mã', type: 'number' }, { key: 'from', label: 'Từ ngày', type: 'date' }, { key: 'to', label: 'Đến ngày', type: 'date' }, { key: 'codes', label: 'Danh sách mã (cách nhau dấu phẩy)', type: 'textarea', full: true }, status], 'Thêm mới chương trình voucher'),
  promotion: cskh('promotion', 'Chương trình khuyến mại',
    [{ key: 'name', label: 'Tên chương trình' }, { key: 'kind', label: 'Hình thức' }, { key: 'from', label: 'Từ ngày', type: 'date' }, { key: 'to', label: 'Đến ngày', type: 'date' }, statusCol],
    [{ key: 'name', label: 'Tên chương trình', required: true, full: true }, { key: 'kind', label: 'Hình thức khuyến mại', type: 'select', options: ['Giảm giá đơn hàng', 'Giảm giá hàng hóa', 'Tặng hàng', 'Mua X tặng Y'] }, { key: 'discountType', label: 'Loại giảm', type: 'select', options: ['%', 'Số tiền'] }, { key: 'discountValue', label: 'Giá trị giảm', type: 'number' }, { key: 'from', label: 'Từ ngày', type: 'date' }, { key: 'to', label: 'Đến ngày', type: 'date' }, { key: 'minOrder', label: 'Áp dụng cho đơn từ', type: 'money' }, status]),
  pointPolicy: cskh('pointPolicy', 'Chính sách tích điểm',
    [{ key: 'name', label: 'Chính sách tích điểm' }, { key: 'from', label: 'Ngày áp dụng', type: 'date' }, { key: 'target', label: 'Đối tượng áp dụng' }],
    [{ key: 'name', label: 'Tên chính sách', required: true, full: true }, { key: 'amountPerPoint', label: 'Số tiền tương ứng 1 điểm', type: 'money', required: true }, { key: 'from', label: 'Ngày áp dụng', type: 'date' }, { key: 'target', label: 'Đối tượng áp dụng', type: 'select', options: ['Tất cả khách hàng', 'Khách hàng thành viên', 'Theo nhóm khách hàng'] }]),
  pointExchange: cskh('pointExchange', 'Chính sách đổi điểm',
    [{ key: 'name', label: 'Chính sách đổi điểm' }, { key: 'from', label: 'Ngày áp dụng', type: 'date' }, { key: 'target', label: 'Đối tượng áp dụng' }],
    [{ key: 'name', label: 'Tên chính sách', required: true, full: true }, { key: 'pointValue', label: 'Giá trị quy đổi 1 điểm (đ)', type: 'money', required: true }, { key: 'minPoint', label: 'Số điểm tối thiểu được đổi', type: 'number' }, { key: 'from', label: 'Ngày áp dụng', type: 'date' }, { key: 'target', label: 'Đối tượng áp dụng', type: 'select', options: ['Tất cả khách hàng', 'Khách hàng thành viên', 'Theo nhóm khách hàng'] }]),
  rankPolicy: cskh('rankPolicy', 'Thẻ thành viên',
    [{ key: 'name', label: 'Chính sách thẻ' }, { key: 'from', label: 'Ngày áp dụng', type: 'date' }],
    [{ key: 'name', label: 'Tên hạng thẻ', required: true }, { key: 'minSpend', label: 'Tổng chi tiêu tối thiểu', type: 'money' }, { key: 'discount', label: '% ưu đãi', type: 'number' }, { key: 'from', label: 'Ngày áp dụng', type: 'date' }, { key: 'desc', label: 'Mô tả quyền lợi', type: 'textarea', full: true }]),
  campaign: cskh('campaign', 'Chiến dịch chăm sóc khách hàng',
    [{ key: 'name', label: 'Tên chiến dịch' }, { key: 'channel', label: 'Kênh gửi' }, { key: 'state', label: 'Trạng thái' }],
    [{ key: 'name', label: 'Tên chiến dịch', required: true, full: true }, { key: 'channel', label: 'Kênh gửi', type: 'select', options: ['SMS', 'Zalo ZNS', 'Email', 'Facebook Messenger'] }, { key: 'trigger', label: 'Thời điểm gửi', type: 'select', options: ['Sinh nhật khách hàng', 'Sau khi mua hàng', 'Khách lâu không quay lại', 'Gửi một lần'] }, { key: 'templateId', label: 'Mẫu tin nhắn', type: 'ref', ref: 'messageTemplate' }, { key: 'customerCategoryId', label: 'Nhóm khách hàng', type: 'ref', ref: 'customerCategory' }, { key: 'state', label: 'Trạng thái', type: 'select', options: ['Đang chạy', 'Tạm dừng', 'Kết thúc'] }]),
  messageTemplate: cskh('messageTemplate', 'Mẫu tin nhắn',
    [{ key: 'name', label: 'Tên mẫu tin nhắn' }, { key: 'channel', label: 'Kênh gửi' }, { key: 'kind', label: 'Loại tin' }, statusCol],
    [{ key: 'name', label: 'Tên mẫu tin nhắn', required: true }, { key: 'channel', label: 'Kênh gửi', type: 'select', options: ['SMS', 'Zalo ZNS', 'Email', 'Facebook Messenger'] }, { key: 'kind', label: 'Loại tin', type: 'select', options: ['Chăm sóc khách hàng', 'Quảng cáo', 'Giao dịch'] }, { key: 'content', label: 'Nội dung (dùng {TenKhachHang}, {TenCuaHang})', type: 'textarea', full: true }, status]),
})
