import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { orderAPI } from '../services/api';
export default function OrderSuccessPage() {
  const { id } = useParams();
  const { data: order, isPending, isError, refetch } = useQuery({
    queryKey: ['order', id],
    queryFn: async () => {
      const { data } = await orderAPI.getById(id);
      if (!data.order || String(data.order._id) !== id) throw new Error('Order unavailable');
      return data.order;
    }, retry: false, staleTime: 0
  });
  return <div className="success-page"><div className="success-card">
    {isPending ? <h1>Checking order…</h1> : isError ? <><h1>Unable to verify order</h1><button type="button" onClick={() => refetch()}>Try again</button></> : <>
      <div className="success-icon">{order.orderStatus === 'cancelled' ? '–' : '✓'}</div>
      <h1>{order.orderStatus === 'cancelled' ? 'Order Cancelled' : 'Order Received!'}</h1>
      <div className="order-number"><p>Order Reference</p><strong>#{order.orderNumber}</strong></div>
      <p>Status: {order.orderStatus.replaceAll('_', ' ')} · Total: ₹{Number(order.totalPrice).toLocaleString('en-IN')} · {order.paymentMethod}</p>
    </>}
    <div style={{display:'flex',gap:12,justifyContent:'center',flexWrap:'wrap'}}><Link className="btn btn-gold" to="/account">View My Orders</Link><Link className="btn btn-outline-dark" to="/collections">Continue Shopping</Link></div>
  </div></div>;
}
