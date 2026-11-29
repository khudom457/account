/** Each statement is prepared separately, then the mutation group is executed in a D1 batch transaction. */
export const INSERT_ORDER = `
INSERT OR IGNORE INTO store_orders
(id,user_id,product_id,product_name,unit_price_cents,quantity,total_cents,status,license,months,request_id,created_at)
SELECT ?,u.id,p.id,p.name,?,?,?,'completed',?,?,?,?
FROM store_products p JOIN store_users u ON u.id=?
WHERE p.id=? AND p.active=1 AND p.price_cents=?
AND COALESCE(p.lifetime_price_cents,0)=?
AND u.balance_cents>=?
AND (SELECT COUNT(*) FROM store_inventory i WHERE i.product_id=p.id AND i.order_id IS NULL)>=?
`;
export const RESERVE_INVENTORY = `
UPDATE store_inventory SET order_id=?
WHERE id IN (SELECT id FROM store_inventory WHERE product_id=? AND order_id IS NULL ORDER BY created_at,id LIMIT ?)
AND EXISTS (SELECT 1 FROM store_orders WHERE id=? AND user_id=?)
`;
export const DEBIT_ORDER = `
UPDATE store_users SET balance_cents=balance_cents-(SELECT total_cents FROM store_orders WHERE id=?)
WHERE id=? AND EXISTS (SELECT 1 FROM store_orders WHERE id=? AND user_id=?)
`;
export const RECORD_ORDER_TRANSACTION = `
INSERT INTO store_transactions (id,user_id,type,amount_cents,description,created_at)
SELECT ?,user_id,'purchase',-total_cents,'Demo purchase: '||product_name,created_at FROM store_orders WHERE id=?
`;
export const REVIEW_TOPUP = `
UPDATE store_topups SET status=?,note=?,review_token=?,reviewed_by=?
WHERE id=? AND status='pending'
`;
export const CREDIT_TOPUP = `
UPDATE store_users SET balance_cents=balance_cents+(SELECT amount_cents FROM store_topups WHERE id=? AND review_token=? AND status='approved')
WHERE id=(SELECT user_id FROM store_topups WHERE id=? AND review_token=? AND status='approved')
`;
export const RECORD_TOPUP_TRANSACTION = `
INSERT INTO store_transactions (id,user_id,type,amount_cents,description,created_at)
SELECT ?,user_id,'topup',amount_cents,'Approved demo credit: '||reference,? FROM store_topups
WHERE id=? AND review_token=? AND status='approved'
`;
