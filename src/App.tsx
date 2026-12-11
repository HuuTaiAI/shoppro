import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { CrudPage } from './components/CrudPage'
import { Layout } from './components/Layout'
import { entities } from './config/entities'
import { Apps } from './pages/Apps'
import { VoucherList, CalculatePrice } from './pages/business/Vouchers'
import { CashAudit, MoneyManagement, OpeningEntry } from './pages/business/Money'
import { PurchaseList, ShipReconcile } from './pages/business/Purchase'
import { Coming } from './pages/Coming'
import { CustomerMembers } from './pages/Crm'
import { Desk } from './pages/Desk'
import { InventoryList, ItemForm } from './pages/Inventory'
import { PurchaseInvoice, SalesInvoice, TaxDeclaration } from './pages/Invoices'
import { DeliveryFailed, GeneralOrders, OtherOrders } from './pages/Orders'
import { Overview } from './pages/Overview'
import { Pos } from './pages/pos/Pos'
import { PosLayout } from './pages/pos/PosLayout'
import { PosMoney, PosOrders, PosReport, PosReturns, PosSetting } from './pages/pos/PosPages'
import { ReportList, ReportViewer } from './pages/Reports'
import { Settings } from './pages/Settings'

function Dict() {
  const { name } = useParams()
  const e = entities[name!]
  if (!e) return <Coming title={name!} />
  return <CrudPage key={name} entity={e} />
}
const E = ({ k }: { k: string }) => <CrudPage key={k} entity={entities[k]} />

export default function App() {
  return (
    <Routes>
      <Route path="/sale" element={<PosLayout />}>
        <Route path="pos" element={<Pos />} />
        <Route path="orders" element={<PosOrders />} />
        <Route path="order-list-return" element={<PosReturns />} />
        <Route path="money" element={<PosMoney />} />
        <Route path="report" element={<PosReport />} />
        <Route path="setting" element={<PosSetting />} />
      </Route>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/menu-getting-started" />} />
        <Route path="/menu-getting-started" element={<Desk />} />
        <Route path="/getting-started" element={<Desk />} />
        <Route path="/general-info" element={<Overview />} />
        <Route path="/general-order" element={<GeneralOrders />} />
        <Route path="/invoice" element={<SalesInvoice />} />
        <Route path="/purchase-invoice" element={<PurchaseInvoice />} />
        <Route path="/tax-declaration" element={<TaxDeclaration />} />
        <Route path="/report-list" element={<ReportList />} />
        <Route path="/report-list/:group" element={<ReportList />} />
        <Route path="/report/:key" element={<ReportViewer />} />
        <Route path="/inventory" element={<InventoryList />} />
        <Route path="/inventory/:id" element={<ItemForm />} />
        <Route path="/dictionary/:name" element={<Dict />} />
        <Route path="/business/inward" element={<VoucherList key="inward" kind="inward" />} />
        <Route path="/business/outward" element={<VoucherList key="outward" kind="outward" />} />
        <Route path="/business/transfer-stock" element={<VoucherList key="transfer" kind="transfer" />} />
        <Route path="/business/auditward" element={<VoucherList key="audit" kind="audit" />} />
        <Route path="/business/calculate-price" element={<CalculatePrice />} />
        <Route path="/business/moneymanagement" element={<MoneyManagement />} />
        <Route path="/business/ca-audit" element={<CashAudit />} />
        <Route path="/business/opening-entry" element={<OpeningEntry />} />
        <Route path="/business/pu-order" element={<PurchaseList key="o" k="puOrder" />} />
        <Route path="/business/pu-request" element={<PurchaseList key="r" k="puRequest" />} />
        <Route path="/business/shipping-partner-reconcile" element={<ShipReconcile />} />
        <Route path="/ocm/other" element={<OtherOrders />} />
        <Route path="/ocm/other-delivery-failed" element={<DeliveryFailed otherOnly />} />
        <Route path="/ocm/delivery-failed" element={<DeliveryFailed />} />
        <Route path="/customer-manage/customer-member" element={<CustomerMembers />} />
        <Route path="/customer-support/coupon" element={<E k="coupon" />} />
        <Route path="/customer-support/voucher" element={<E k="voucher" />} />
        <Route path="/customer-support/point-setting" element={<E k="pointPolicy" />} />
        <Route path="/customer-support/point-exchange-setting" element={<E k="pointExchange" />} />
        <Route path="/customer-support/rank-setting" element={<E k="rankPolicy" />} />
        <Route path="/customer-support/customer-campaign" element={<E k="campaign" />} />
        <Route path="/customer-support/message-sample" element={<E k="messageTemplate" />} />
        <Route path="/promotion" element={<E k="promotion" />} />
        <Route path="/application" element={<Apps />} />
        <Route path="/ecom/general" element={<Navigate to="/ecom/general/general-setting" />} />
        <Route path="/ecom/general/:section" element={<Settings />} />
        <Route path="*" element={<Coming title="Trang" />} />
      </Route>
    </Routes>
  )
}
