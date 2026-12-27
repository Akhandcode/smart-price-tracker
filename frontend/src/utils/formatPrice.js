export function formatePrice(amount) {
    if(amount==null) return null;
    return `₹${amount.toLocaleString("en-IN")}`;
}