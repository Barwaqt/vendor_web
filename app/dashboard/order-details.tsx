import Image from 'next/image';
import {useEffect,useState} from 'react';
import {api,money,type VendorOrder,type Contact} from '../components/commerce-client';
type FullProduct={id:string;name:string;description:string;priceMinor:number;stock:number;active:boolean;images:string[];attributes:Record<string,string>;category?:{name:string};vendor?:{name:string;city:string;zone:string};reviews?:{rating:number;comment:string;createdAt:string}[]};
const statusLabels:Record<string,string>={NEW:'New',PREPARING:'Preparing',READY:'Ready for Pickup',ASSIGNED:'Assigned',PICKED_UP:'On the way',DELIVERED:'Completed',FAILED:'Failed',CANCELLED:'Cancelled',RETURNED:'Returned'};
const statusKey=(status:string)=>status.toLowerCase().replaceAll('_','-');
function ProductDetails({productId,onClose}:{productId:string;onClose:()=>void}){
 const [data,setData]=useState<FullProduct|null>(null);const [error,setError]=useState('');
 useEffect(()=>{let live=true;api<FullProduct>('/catalog/products/'+productId).then(d=>{if(live)setData(d);}).catch(()=>{if(live)setError('This product is no longer published. Order snapshot is shown below.');});return ()=>{live=false;};},[productId]);
 const img=data?.images?.[0];
 return <div className="modal-backdrop" onClick={onClose} style={{zIndex:200}}><section className="modal" role="dialog" aria-modal="true" aria-label="Product details" style={{width:560,maxHeight:'90dvh',overflow:'auto'}} onClick={e=>e.stopPropagation()}><button className="modal-close" aria-label="Close product details" onClick={onClose}>×</button>{!data&&!error&&<p>Loading product details…</p>}{error&&<p className="muted">{error}</p>}{data&&<><h2 style={{fontSize:20}}>{data.name}</h2>{img&&<Image src={img} unoptimized alt={data.name} width={520} height={340} style={{width:'100%',height:'auto',objectFit:'contain',borderRadius:12}}/>}<p><b>{money(data.priceMinor)}</b> · {data.stock} in stock · {data.active?'Published':'Unpublished'}</p>{data.description&&<p className="muted">{data.description}</p>}{data.category&&<p className="muted">Category: {data.category.name}</p>}{data.vendor&&<p className="muted">Vendor: {data.vendor.name} · {data.vendor.zone}, {data.vendor.city}</p>}{Object.keys(data.attributes||{}).length>0&&<dl className="settlement">{Object.entries(data.attributes).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}{data.reviews&&data.reviews.length>0&&<><h3>Recent reviews</h3>{data.reviews.slice(0,5).map((r,i)=><p key={i} className="muted">★ {r.rating} — {r.comment}</p>)}</>}</>}<p className="muted" style={{fontSize:11}}>Product ID: {productId}</p></section></div>;
}
function Row({label,children}:{label:string;children:React.ReactNode}){
 return <div><dt>{label}</dt><dd>{children}</dd></div>;
}
function Person({person}:{person?:Contact|null}){
 if(!person)return <span className="order-dim">Not available</span>;
 return <>{[person.firstName,person.lastName].filter(Boolean).join(' ')}</>;
}
export function OrderDetails({order,onClose,busy,onAction,notice}:{order:VendorOrder;onClose:()=>void;busy:boolean;onAction:(action:string)=>void;notice:string}){
 const [selectedProduct,setSelectedProduct]=useState<string|null>(null);
 const a=order.order?.address;
 const customer=order.order?.customer;
 const hasPin=typeof a?.latitude==='number'&&typeof a?.longitude==='number';
 const destination=hasPin?`${a!.latitude},${a!.longitude}`:[a?.street,a?.building,a?.apartment,a?.zone,a?.city,'Pakistan'].filter(Boolean).join(', ');
 const created=new Date(order.createdAt).toLocaleString();
 const units=order.items.reduce((n,i)=>n+i.quantity,0);
 const statusLabel=statusLabels[order.status]||order.status;
 const customerName=customer?[customer.firstName,customer.lastName].filter(Boolean).join(' '):'';
 const rawPaymentStatus=order.order?.payment?.status?.replaceAll('_',' ');
 const paymentStatus=rawPaymentStatus&&rawPaymentStatus.toUpperCase()!=='PENDING'?rawPaymentStatus:(order.cashReceived?'Received by platform':'Cash on delivery · collection pending');
 const deliveryText=order.deliveryOption
  ?`Customer chose ${order.deliveryOption==='EXPRESS'?'express':'standard'} delivery${order.deliveryEtaMinutes?` (promised within ${order.deliveryEtaMinutes>=1440?`${Math.round(order.deliveryEtaMinutes/1440)} day${Math.round(order.deliveryEtaMinutes/1440)===1?'':'s'}`:`${order.deliveryEtaMinutes%60===0?`${order.deliveryEtaMinutes/60} hour${order.deliveryEtaMinutes===60?'':'s'}`:`${order.deliveryEtaMinutes} minutes`}`})`:'.'}`
  :'';
 useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if(e.key!=='Escape')return;if(selectedProduct)setSelectedProduct(null);else onClose();};addEventListener('keydown',onKey);return()=>removeEventListener('keydown',onKey);},[selectedProduct,onClose]);
 const events=order.events||[];
 return <div className="order-backdrop" onClick={onClose}>
  <section className="order-modal" role="dialog" aria-modal="true" aria-labelledby="order-modal-title" onClick={e=>e.stopPropagation()}>
   <header className="order-head">
    <div className="order-head-text">
     <div className="order-head-title">
      <h2 id="order-modal-title">Order #{order.id}</h2>
      <span className={`order-status ${statusKey(order.status)}`}><i/>{statusLabel}</span>
     </div>
     <p className="order-head-meta">
      {customerName&&<span>{customerName}</span>}
      <span>{created}</span>
      <span>Checkout reference {order.orderId}</span>
     </p>
    </div>
    <div className="order-head-side">
     <span className="order-total-chip">PKR {new Intl.NumberFormat('en-PK').format(order.totalMinor/100)} · {units} items · {order.order?.paymentMethod||'COD'}</span>
     <button type="button" className="order-close" aria-label="Close order details" onClick={onClose}>×</button>
    </div>
   </header>
   <div className="order-body">
    <div className="order-col">
     <section className="order-card">
      <h3>Customer account</h3>
      <dl className="order-rows">
       <Row label="Name">{customerName||<span className="order-dim">Not available</span>}</Row>
       <Row label="Phone">{customer?.phone?<a href={`tel:${customer.phone}`}>{customer.phone}</a>:<span className="order-dim">Not provided</span>}</Row>
       {customer?.email&&<Row label="Email"><a href={`mailto:${customer.email}`}>{customer.email}</a></Row>}
      </dl>
     </section>
     <section className="order-card">
      <h3>Delivery recipient &amp; location</h3>
      {a?<dl className="order-rows">
       <Row label="Recipient"><Person person={a}/></Row>
       <Row label="Phone">{a.phone?<a href={`tel:${a.phone}`}>{a.phone}</a>:<span className="order-dim">Not provided</span>}</Row>
       <Row label="Address type">{a.kind||<span className="order-dim">Not provided</span>}</Row>
       <Row label="Apartment / floor">{a.apartment||<span className="order-dim">Not provided</span>}</Row>
       <Row label="Building">{a.building||<span className="order-dim">Not provided</span>}</Row>
       <Row label="Street">{a.street||<span className="order-dim">Not provided</span>}</Row>
       <Row label="Area / zone">{a.zone||<span className="order-dim">Not provided</span>}</Row>
       <Row label="City">{a.city||<span className="order-dim">Not provided</span>}</Row>
       <Row label="Delivery instructions">{a.directions||<span className="order-dim">Not provided</span>}</Row>
       <Row label="Saved location">{hasPin?<>{a.latitude}, {a.longitude}</>:<span className="order-dim">No map pin saved</span>}</Row>
      </dl>:<p className="order-note">Delivery address unavailable</p>}
      {a&&<a className="order-link" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`} target="_blank" rel="noreferrer">Open delivery location in Maps ↗</a>}
     </section>
    </div>
    <div className="order-col">
     <section className="order-card">
      <h3>Delivery</h3>
      {deliveryText&&<p className="order-lead">{deliveryText}</p>}
      <dl className="order-rows">
       <Row label="Scheduled window">{order.order?.deliveryWindow?<>{new Date(order.order.deliveryWindow.startsAt).toLocaleString()} – {new Date(order.order.deliveryWindow.endsAt).toLocaleString()}</>:<span className="order-dim">No scheduled window</span>}</Row>
       <Row label="Assigned rider">{order.rider?<>{[order.rider.firstName,order.rider.lastName].filter(Boolean).join(' ')}{order.rider.phone&&<> · <a href={`tel:${order.rider.phone}`}>{order.rider.phone}</a></>}</>:<span className="order-dim">Not assigned yet</span>}</Row>
       {typeof order.latitude==='number'&&typeof order.longitude==='number'&&<Row label="Rider location"><a href={`https://www.google.com/maps?q=${order.latitude},${order.longitude}`} target="_blank" rel="noreferrer">View on Maps ↗</a></Row>}
       {order.deliveredAt&&<Row label="Delivered at">{new Date(order.deliveredAt).toLocaleString()}</Row>}
       {order.failureReason&&<Row label="Delivery issue">{order.failureReason}</Row>}
      </dl>
     </section>
     <section className="order-card">
      <h3>Order status &amp; history</h3>
      {events.length?<ol className="order-steps">{events.map((e,i)=><li key={i} className={i===events.length-1?'is-current':undefined}><span className="order-step-dot">{i+1}</span><b>{statusLabels[e.status]||e.status}</b>{e.note&&<small>{e.note}</small>}<time>{new Date(e.createdAt).toLocaleString()}</time></li>)}</ol>:<p className="order-note">No status events recorded.</p>}
     </section>
     <section className="order-card">
      <h3>Payment &amp; totals</h3>
      <dl className="order-rows">
       <Row label="Method">{order.order?.paymentMethod||<span className="order-dim">—</span>}</Row>
       <Row label="Payment status">{paymentStatus}</Row>
       <Row label="Items subtotal">{money(order.subtotalMinor)}</Row>
       <Row label="Discount">{money(order.discountMinor||0)}</Row>
       <Row label="Delivery fee">{money(order.deliveryMinor||0)}</Row>
       <Row label="Order total"><b>{money(order.totalMinor)}</b></Row>
       <Row label="Platform commission">{money(order.commissionMinor||0)}</Row>
       <Row label="Vendor payable"><b className="order-payable">{money(order.payableMinor||0)}</b></Row>
      </dl>
     </section>
    </div>
    <section className="order-card order-items-card">
     <h3>Items ({units})</h3>
     {order.items.length?<table className="order-table">
      <thead><tr><th>Product</th><th>Qty</th><th>Unit price</th><th>Line total</th></tr></thead>
      <tbody>{order.items.map(i=><tr key={i.productId}>
       <td><div className="order-item-product">
        <span className="order-item-thumb">{i.image?<Image src={i.image} unoptimized alt={i.name} width={34} height={34}/>:null}</span>
        <div>
         <button type="button" className="order-product-link" onClick={()=>setSelectedProduct(i.productId)} title="View product details">{i.name}</button>
         {i.variantName&&<p>{i.variantName}</p>}
         <p>Product ID: {i.productId}</p>
        </div>
       </div></td>
       <td>{i.quantity}</td>
       <td>{money(i.unitPriceMinor)}</td>
       <td><b>{money(i.unitPriceMinor*i.quantity)}</b></td>
      </tr>)}</tbody>
     </table>:<p className="order-note">No items on this order.</p>}
     {order.proofImage&&<div className="order-proof">
      <h3>Delivery photo</h3>
      <a href={order.proofImage} target="_blank" rel="noreferrer"><Image src={order.proofImage} unoptimized alt="Delivery photo uploaded by the rider" width={640} height={480}/></a>
     </div>}
    </section>
   </div>
   {(notice||(order.order?.paymentMethod!=='COD'&&!order.cashReceived)||order.status==='NEW'||order.status==='PREPARING')&&<footer className="order-foot">
    <div className="order-foot-messages">
     {notice&&<p className="order-error" role="alert">{notice}</p>}
     {order.order?.paymentMethod!=='COD'&&!order.cashReceived&&<p className="order-hint">Awaiting platform payment verification.</p>}
    </div>
    <div className="order-foot-actions">
     {order.status==='NEW'&&<><button type="button" className="order-secondary" disabled={busy} onClick={()=>onAction('reject')}>Reject order</button><button type="button" className="order-primary" disabled={busy||(order.order?.paymentMethod!=='COD'&&!order.cashReceived)} onClick={()=>onAction('accept')}>Accept order</button></>}
     {order.status==='PREPARING'&&<button type="button" className="order-primary" disabled={busy} onClick={()=>onAction('ready')}>Ready for pickup</button>}
    </div>
   </footer>}
  </section>
  {selectedProduct&&<ProductDetails productId={selectedProduct} onClose={()=>setSelectedProduct(null)}/>}
 </div>;
}
