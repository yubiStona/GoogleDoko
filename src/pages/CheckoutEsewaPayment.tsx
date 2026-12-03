import { useEffect, useState } from "react";
import { AlertCircle, LockKeyhole, ShieldCheck } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import CheckoutShell from "../components/CheckoutShell";
import { api } from "../api/client";

type CheckoutOrder = {
  id?: string;
  total?: number;
  grandTotal?: number;
  paymentStatus?: string;
  fromCart?: boolean;
  clearCartAfterPayment?: boolean;
  products?: { name?: string; quantity?: number; price?: number }[];
  items?: { name?: string; quantity?: number; price?: number }[];
};

function CheckoutEsewaPayment() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const orderId = String(location.state?.orderId || params.get("orderId") || "");
  const [order, setOrder] = useState<CheckoutOrder | null>(location.state?.order ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!orderId) {
      navigate("/checkout/review", { replace: true });
      return;
    }
    if (!order) {
      api.getOrderById(orderId)
        .then((result) => setOrder(result?.data?.order ?? result?.data ?? result?.order ?? result))
        .catch(() => setError("We could not load this checkout. Return to your order review and try again."));
    }
  }, [navigate, order, orderId]);

  async function continueToEsewa() {
    if (busy || !orderId) return;
    setBusy(true);
    setError("");
    try {
      const checkout = await api.initiateEsewaPayment(orderId);
      const form = document.createElement("form");
      form.method = "POST";
      form.action = checkout.action;
      form.style.display = "none";
      for (const [name, value] of Object.entries(checkout.fields)) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = value;
        form.appendChild(input);
      }
      document.body.appendChild(form);
      form.submit();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start eSewa checkout. Please try again.");
      setBusy(false);
    }
  }

  const amount = Number(order?.total ?? order?.grandTotal ?? 0);
  const products = order?.items ?? order?.products ?? [];

  return (
    <CheckoutShell step={3}>
      <div className="checkout-layout co-esewa-layout">
        <section className="co-form-card">
          <div className="co-esewa-brand" aria-label="eSewa secure payment">
            <span className="co-esewa-mark">e</span>
            <div><strong>Pay with eSewa</strong><small>Secure online payment</small></div>
          </div>
          <h1>Review payment</h1>
          <p className="co-esewa-intro">You’ll continue to eSewa’s secure payment page to authorize this payment. Your order is confirmed only after eSewa verifies it.</p>

          <div className="co-esewa-order">
            <div><span>Order reference</span><strong>{orderId}</strong></div>
            <div><span>Amount due</span><strong className="co-esewa-amount">Rs. {amount.toLocaleString()}</strong></div>
          </div>

          {products.length > 0 && (
            <div className="co-esewa-items">
              <strong>Items in this order</strong>
              {products.map((item, index) => (
                <div key={`${item.name || "item"}-${index}`}>
                  <span>{item.name || "Product"} × {item.quantity || 1}</span>
                  <span>Rs. {(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}

          <div className="co-esewa-notice"><ShieldCheck size={20} /><span>We keep your cart until payment is verified. If payment is cancelled or fails, no order is sent for fulfillment.</span></div>
          {error && <p className="auth-error" role="alert"><AlertCircle size={16} /> {error}</p>}
          <button type="button" className="co-continue co-esewa-continue" onClick={continueToEsewa} disabled={busy || !orderId}>
            {busy ? "Connecting to eSewa…" : `Continue to eSewa · Rs. ${amount.toLocaleString()}`}
            <LockKeyhole size={17} />
          </button>
          <p className="co-esewa-footnote">Payment details are entered on eSewa. GoogleDoko does not store your wallet credentials.</p>
        </section>
      </div>
    </CheckoutShell>
  );
}

export default CheckoutEsewaPayment;
