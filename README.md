# SS Creative

SS Creative is a small online shop for handmade pipe-cleaner flowers, cute friends, and gifts. It is built with plain HTML, CSS, and JavaScript, so there is no build step or software to install.

## Preview the site

Open `index.html` in a web browser. On GitHub Pages, the same file is the home page.

## Pages

- `index.html` — home page and featured gifts
- `shop.html` — product catalog, search, category filters, and sorting
- `product.html?id=1` — product details
- `cart.html` — saved cart, quantities, and order total
- `checkout.html` — delivery form, WhatsApp order message, and UPI section
- `about.html` — the SS Creative story
- `contact.html` — contact form, review form, and FAQs

## Edit the products

Open `js/products.js` and edit the `SSCreativeProducts` list. Each product has a name, category, price in rupees, description, image, and image description. Keep each product ID unique. The current products and vector artwork are starter placeholders; replace them with your real product details and photos.

## Add your contact and payment details

Open `js/main.js` and fill in the `STORE_CONFIG` values near the top:

- `whatsappNumber` — digits only, including country code (example: `919876543210`)
- `phone` — customer phone number
- `email` — customer support email
- `upiId` — merchant UPI ID

Replace `images/upi-qr-placeholder.svg` with your real UPI QR code. The current QR is only a sample and cannot be scanned. Replace `https://your-domain.com` in the page Open Graph tags with your final website address when you choose a domain.

## Orders and payments

The cart is stored in the customer's browser. Checkout prepares an order message and opens WhatsApp. Online UPI payment details are placeholders until you add your own UPI ID and QR code. Shipping charges and delivery timing should be confirmed with customers before an order is finalized.

The contact and review forms open a prepared WhatsApp message; they do not send it automatically. Customers must review and send the message themselves.

## Publish on GitHub Pages

Upload this project to a GitHub repository, then enable **Settings → Pages** and choose the `main` branch and `/ (root)` folder as the publishing source. GitHub Pages will host the static site for free.
