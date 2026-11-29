export type Language = "km" | "en";
export const LANGUAGE_STORAGE_KEY = "soahoem-language";
export function isLanguage(value: unknown): value is Language { return value === "km" || value === "en"; }

// Only application messages are translated; customer content and payloads retain their original values.
const messages: Record<string, string> = {
  "Saved successfully": "រក្សាទុកបានជោគជ័យ",
  "Unable to load inventory.": "មិនអាចទាញយកទិន្នន័យស្តុកបានទេ។",
  "The price must be greater than zero.": "តម្លៃត្រូវតែធំជាងសូន្យ។",
  "Use an HTTPS image URL or a local path.": "សូមប្រើតំណរូបភាព HTTPS ឬផ្លូវក្នុងវេបសាយ។",
  "Enter between 1 and 500 lines.": "សូមបញ្ចូលពី ១ ដល់ ៥០០ បន្ទាត់។",
  "Amount must be between $0.01 and $10,000.": "ចំនួនត្រូវតែពី $0.01 ដល់ $10,000។",
  "Enter a valid amount with at most two decimal places.": "សូមបញ្ចូលចំនួនប្រាក់ត្រឹមត្រូវ ដោយមានទសភាគមិនលើសពី ២ ខ្ទង់។",
  "Enter a valid amount.": "សូមបញ្ចូលចំនួនប្រាក់ឱ្យបានត្រឹមត្រូវ។",
  "Updated store settings and content": "បានកែការកំណត់ និងខ្លឹមសារហាង",
  "Updated customer display name": "បានកែឈ្មោះអតិថិជន",
  "Approved demo top-up request": "បានអនុម័តសំណើបញ្ចូលសមតុល្យសាកល្បង",
  "Rejected demo top-up request": "បានបដិសេធសំណើបញ្ចូលសមតុល្យសាកល្បង",
  "Replied to support ticket (open)": "បានឆ្លើយតបសំណើជំនួយ និងរក្សាស្ថានភាពបើក",
  "Replied to support ticket (closed)": "បានឆ្លើយតប និងបិទសំណើជំនួយ",
  "Use an HTTPS URL or a local path.": "សូមប្រើតំណ HTTPS ឬផ្លូវទំព័រក្នុងហាង។",
  "Use an HTTPS QR image URL or a local asset path.": "សូមប្រើតំណរូបភាព QR ប្រភេទ HTTPS ឬផ្លូវរូបភាពក្នុងហាង។",
  "Choose a six-digit hex color.": "សូមជ្រើសរើសកូដពណ៌ដែលមានសញ្ញា # និងតួអក្សរ ៦ តួ។",
  "Use at most 12 links in each section.": "សូមប្រើតំណភ្ជាប់មិនលើសពី ១២ ក្នុងផ្នែកនីមួយៗ។",
  "Each link needs a unique ID.": "តំណនីមួយៗត្រូវមានលេខសម្គាល់ដែលមិនស្ទួនគ្នា។",
  "Use at most 400 interface text overrides.": "សូមកែអត្ថបទផ្ទាំងប្រើប្រាស់មិនលើសពី ៤០០ កន្លែង។",
  "Interface text is too large.": "អត្ថបទផ្ទាំងប្រើប្រាស់មានទំហំធំពេក។",
  "Choose available, delivered or all inventory.": "សូមជ្រើសរើសស្តុកដែលនៅសល់ បានចែកជូន ឬទាំងអស់។",
  "The adjustment must be greater or less than zero.": "ចំនួនកែសមតុល្យត្រូវធំជាង ឬតូចជាងសូន្យ។",
  "The adjustment would make the balance negative or exceed the wallet limit.": "ការកែនេះនឹងធ្វើឱ្យសមតុល្យអវិជ្ជមាន ឬលើសកម្រិតកាបូបប្រាក់។",
  "Customer not found.": "រកមិនឃើញអតិថិជន។",
  "Order not found.": "រកមិនឃើញការបញ្ជាទិញ។",
  "This order cannot be refunded or has already been refunded.": "ការបញ្ជាទិញនេះមិនអាចសងសមតុល្យវិញបានទេ ឬបានសងរួចហើយ។",
  "This inventory item was already delivered or no longer exists.": "ស្តុកនេះបានចែកជូនអតិថិជនរួចហើយ ឬលែងមាន។",
  "This request ID was already used for a different change.": "លេខសម្គាល់សំណើនេះត្រូវបានប្រើសម្រាប់ការកែប្រែផ្សេងរួចហើយ។",
  "Use letters, numbers, underscores or hyphens in the request ID.": "លេខសម្គាល់សំណើត្រូវប្រើអក្សរ លេខ សញ្ញា _ ឬសញ្ញា -។",
  "Unable to load store data. Please try again.": "មិនអាចទាញយកទិន្នន័យបាន។ សូមព្យាយាមម្ដងទៀត។",
  "Unable to save. Please try again.": "មិនអាចរក្សាទុកបាន។ សូមព្យាយាមម្ដងទៀត។",
  "Unable to sign out. Please try again.": "មិនអាចចាកចេញបាន។ សូមព្យាយាមម្ដងទៀត។",
  "Data refreshed.": "ទិន្នន័យត្រូវបានធ្វើបច្ចុប្បន្នភាព។",
  "Your order was placed successfully.": "ការបញ្ជាទិញរបស់អ្នកបានជោគជ័យ។",
  "Your top-up request was sent. Waiting for admin approval.": "សំណើបញ្ចូលប្រាក់បានផ្ញើរួច។ កំពុងរង់ចាំការអនុម័តពីអ្នកគ្រប់គ្រង។",
  "Your support request was sent.": "សំណើជំនួយរបស់អ្នកបានផ្ញើរួច។",
  "Inventory added successfully.": "បន្ថែមស្តុកបានជោគជ័យ។",
  "Request approved and balance credited.": "បានអនុម័តសំណើ និងបន្ថែមសមតុល្យរួច។",
  "Request rejected.": "បានបដិសេធសំណើ។",
  "Your name has been saved.": "ឈ្មោះរបស់អ្នកត្រូវបានរក្សាទុក។",
  "Demo deposit request submitted. Waiting for administrator approval.": "បានដាក់សំណើបញ្ចូលទឹកប្រាក់សាកល្បង។ កំពុងរង់ចាំអ្នកគ្រប់គ្រងអនុម័ត។",
  "Preview only · no real payment has been received": "សម្រាប់សាកល្បងប៉ុណ្ណោះ · មិនមានការទទួលប្រាក់ពិតទេ",
  "Unable to complete this account request. Please try again.": "មិនអាចបញ្ចប់សំណើគណនីនេះបានទេ។ សូមព្យាយាមម្ដងទៀត។",
  "The store could not complete this request. Please try again.": "ហាងមិនអាចបញ្ចប់សំណើនេះបានទេ។ សូមព្យាយាមម្ដងទៀត។",
  "Enter a valid email address.": "សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលឱ្យបានត្រឹមត្រូវ។",
  "Email or password is incorrect.": "អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។",
  "Name must contain 1–100 characters.": "ឈ្មោះត្រូវមានពី ១ ដល់ ១០០ តួអក្សរ។",
  "Unable to create an account with those details. Try signing in.": "មិនអាចបង្កើតគណនីជាមួយព័ត៌មាននេះបានទេ។ សូមសាកល្បងចូលគណនី។",
  "Account storage is unavailable. Please try again.": "មិនអាចភ្ជាប់ទិន្នន័យគណនីបានទេ។ សូមព្យាយាមម្ដងទៀត។",
  "Sign-in is temporarily busy. Please try again.": "ប្រព័ន្ធចូលគណនីកំពុងរវល់។ សូមព្យាយាមម្ដងទៀត។",
  "Sign-in is temporarily unavailable. Please try again.": "មិនអាចចូលគណនីបានបណ្ដោះអាសន្ន។ សូមព្យាយាមម្ដងទៀត។",
  "Too many attempts. Please try again later.": "អ្នកបានព្យាយាមច្រើនដងពេក។ សូមរង់ចាំបន្តិច រួចព្យាយាមម្ដងទៀត។",
  "Sign in with your email and password before changing the password.": "សូមចូលគណនីជាមួយអ៊ីមែល និងពាក្យសម្ងាត់ មុនពេលប្ដូរពាក្យសម្ងាត់។",
  "The current password is incorrect.": "ពាក្យសម្ងាត់បច្ចុប្បន្នមិនត្រឹមត្រូវ។",
  "Your account changed. Please sign in again.": "ព័ត៌មានគណនីបានផ្លាស់ប្ដូរ។ សូមចូលគណនីម្ដងទៀត។",
  "Your session expired. Please sign in again.": "ការចូលគណនីបានផុតកំណត់។ សូមចូលគណនីម្ដងទៀត។",
  "Please sign in to continue.": "សូមចូលគណនីដើម្បីបន្ត។",
  "Unable to open your store account.": "មិនអាចបើកគណនីហាងរបស់អ្នកបានទេ។",
  "This request must come from the store itself.": "សូមធ្វើប្រតិបត្តិការនេះតាមគេហទំព័រហាងផ្ទាល់។",
  "A secure connection is required.": "ត្រូវប្រើការតភ្ជាប់ដែលមានសុវត្ថិភាព។",
  "Send application/json.": "ទម្រង់ទិន្នន័យមិនត្រឹមត្រូវ។ សូមសាកល្បងម្ដងទៀតតាមទម្រង់របស់ហាង។",
  "The request is too large.": "ទិន្នន័យដែលផ្ញើមានទំហំធំពេក។",
  "Enter the requested account details.": "សូមបញ្ចូលព័ត៌មានគណនីដែលបានស្នើសុំ។",
  "Invalid JSON request.": "ទិន្នន័យសំណើមិនត្រឹមត្រូវ។",
  "Choose a valid account action.": "សូមជ្រើសរើសសកម្មភាពគណនីឱ្យបានត្រឹមត្រូវ។",
  "Store database is not configured yet.": "មូលដ្ឋានទិន្នន័យហាងមិនទាន់បានកំណត់។",
  "This product is unavailable.": "ទំនិញនេះមិនមានសម្រាប់ទិញទេ។",
  "A lifetime license is unavailable for this product.": "ទំនិញនេះមិនមានអាជ្ញាបណ្ណប្រើប្រាស់អចិន្ត្រៃយ៍ទេ។",
  "The order total is too large.": "តម្លៃសរុបនៃការបញ្ជាទិញធំពេក។",
  "Your demo balance is too low. Add demo credit in your wallet.": "សមតុល្យសាកល្បងរបស់អ្នកមិនគ្រប់គ្រាន់។ សូមបញ្ចូលសមតុល្យក្នុងកាបូបប្រាក់។",
  "Stock or price changed. Please refresh and try again.": "ស្តុក ឬតម្លៃបានផ្លាស់ប្ដូរ។ សូមផ្ទុកទំព័រឡើងវិញ រួចព្យាយាមម្ដងទៀត។",
  "Product type must be account or tool.": "ប្រភេទទំនិញត្រូវតែជាគណនី ឬឧបករណ៍។",
  "Use at most 12 description lines.": "សូមប្រើការពិពណ៌នាមិនលើសពី ១២ បន្ទាត់។",
  "Active must be true or false.": "សូមជ្រើសរើសថាតើត្រូវបង្ហាញទំនិញឬអត់។",
  "Use an HTTPS image URL or a local asset path.": "សូមប្រើតំណរូបភាព HTTPS ឬផ្លូវឯកសាររូបភាពក្នុងគេហទំព័រ។",
  "This store is in demonstration mode. Live payments and live inventory require a separate setup.": "ហាងនេះកំពុងស្ថិតក្នុងរបៀបសាកល្បង។ ការទូទាត់ និងស្តុកពិតត្រូវការការកំណត់បន្ថែម។",
  "Enter a Telegram username or an https://t.me/ link.": "សូមបញ្ចូលឈ្មោះអ្នកប្រើ Telegram ឬតំណ https://t.me/។",
  "Use an HTTPS QR image URL.": "សូមប្រើតំណរូបភាព QR ដែលចាប់ផ្ដើមដោយ HTTPS។",
  "Administrator access is required.": "ត្រូវមានសិទ្ធិអ្នកគ្រប់គ្រងហាង។",
  "Review your pending requests before adding another.": "សូមពិនិត្យសំណើដែលកំពុងរង់ចាំ មុនពេលបន្ថែមសំណើថ្មី។",
  "You already submitted this reference. Check your wallet history.": "អ្នកបានផ្ញើលេខយោងនេះរួចហើយ។ សូមពិនិត្យប្រវត្តិកាបូបប្រាក់។",
  "Product not found.": "រកមិនឃើញទំនិញ។",
  "Import between 1 and 500 demo inventory lines.": "សូមបញ្ចូលទិន្នន័យស្តុកសាកល្បងពី ១ ដល់ ៥០០ បន្ទាត់។",
  "This demonstration store accepts inventory beginning with DEMO- only. Do not enter real credentials.": "ស្តុកសាកល្បងត្រូវចាប់ផ្ដើមដោយ DEMO-។ សូមកុំបញ្ចូលព័ត៌មានសម្ងាត់គណនីពិត។",
  "Choose approved or rejected.": "សូមជ្រើសរើសអនុម័ត ឬបដិសេធ។",
  "This request was already reviewed or no longer exists.": "សំណើនេះបានពិនិត្យរួចហើយ ឬលែងមាន។",
  "Choose open or closed.": "សូមជ្រើសរើសបើក ឬបិទ។",
  "Ticket not found.": "រកមិនឃើញសំណើជំនួយ។",
  "Unknown store action.": "សកម្មភាពហាងមិនត្រឹមត្រូវ។",
  "Administrator actions are unavailable in the customer preview.": "មុខងារអ្នកគ្រប់គ្រងមិនមានក្នុងការសាកល្បងជាអតិថិជនទេ។",
  "Start the customer preview before making changes.": "សូមបើកការសាកល្បងជាអតិថិជន មុនពេលកែប្រែ។",
  "Choose a valid preview action.": "សូមជ្រើសរើសសកម្មភាពសាកល្បងឱ្យបានត្រឹមត្រូវ។",
  "Choose a monthly or lifetime license.": "សូមជ្រើសរើសអាជ្ញាបណ្ណប្រចាំខែ ឬអចិន្ត្រៃយ៍។",
  "Insufficient balance. Create or sign in to your store account to request a wallet top-up.": "សមតុល្យមិនគ្រប់គ្រាន់។ សូមបង្កើត ឬចូលគណនីហាង ដើម្បីស្នើសុំបញ្ចូលសមតុល្យ។",
  "This payment reference has already been submitted in the preview.": "លេខយោងការទូទាត់នេះត្រូវបានផ្ញើរួចហើយក្នុងការសាកល្បង។",
  "Enter the product details.": "សូមបញ្ចូលព័ត៌មានលម្អិតនៃទំនិញ។",
  "This product no longer exists.": "ទំនិញនេះលែងមានទៀតហើយ។",
  "Choose an account or tool product.": "សូមជ្រើសរើសទំនិញប្រភេទគណនី ឬឧបករណ៍។",
  "Select an existing product.": "សូមជ្រើសរើសទំនិញដែលមានស្រាប់។",
  "Enter at least one preview inventory item.": "សូមបញ្ចូលទំនិញស្តុកសាកល្បងយ៉ាងហោចណាស់មួយ។",
  "Add no more than 10,000 preview items at once.": "សូមបញ្ចូលស្តុកសាកល្បងមិនលើសពី ១០,០០០ ក្នុងមួយដង។",
  "Approve or reject this top-up.": "សូមអនុម័ត ឬបដិសេធសំណើបញ្ចូលសមតុល្យនេះ។",
  "This top-up no longer exists.": "សំណើបញ្ចូលសមតុល្យនេះលែងមានទៀតហើយ។",
  "This top-up has already been reviewed.": "សំណើបញ្ចូលសមតុល្យនេះបានពិនិត្យរួចហើយ។",
  "The preview customer no longer exists.": "គណនីអតិថិជនសាកល្បងនេះលែងមានទៀតហើយ។",
  "This support ticket no longer exists.": "សំណើជំនួយនេះលែងមានទៀតហើយ។",
  "Choose an open or closed ticket status.": "សូមជ្រើសរើសស្ថានភាពសំណើជំនួយ៖ បើក ឬបិទ។",
  "Enter the store settings.": "សូមបញ្ចូលការកំណត់ហាង។",
  "Store settings must be text.": "ការកំណត់ហាងត្រូវជាអត្ថបទ។",
  "Enter a store name.": "សូមបញ្ចូលឈ្មោះហាង។",
  "This action is unavailable in the browser preview.": "សកម្មភាពនេះមិនមានក្នុងការសាកល្បងតាមកម្មវិធីរុករកទេ។",
  "Failed to fetch": "មិនអាចភ្ជាប់ទៅប្រព័ន្ធបានទេ។ សូមពិនិត្យអ៊ីនធឺណិត រួចព្យាយាមម្ដងទៀត។",
  "NetworkError when attempting to fetch resource.": "មិនអាចភ្ជាប់ទៅប្រព័ន្ធបានទេ។ សូមពិនិត្យអ៊ីនធឺណិត រួចព្យាយាមម្ដងទៀត។",
};
const englishMessages = new Map(Object.entries(messages).map(([en, km]) => [km, en]));
const fieldNames: Record<string, string> = {
  "Store content": "ខ្លឹមសារហាង", Branding: "រូបរាងហាង", Announcements: "សេចក្ដីជូនដំណឹង", Navigation: "ម៉ឺនុយ", Footer: "ផ្នែកខាងក្រោម", Pages: "ទំព័រ", "Interface text": "អត្ថបទផ្ទាំងប្រើប្រាស់", "Interface text key": "លេខសម្គាល់អត្ថបទ", "Logo URL": "តំណឡូហ្គោ", "Content width": "ទទឹងខ្លឹមសារ", "Corner radius": "ភាពមូលនៃជ្រុង", "Announcement title": "ចំណងជើងសេចក្ដីជូនដំណឹង", "Announcement body": "ខ្លឹមសារសេចក្ដីជូនដំណឹង", "Video label": "អត្ថបទតំណវីដេអូ", "Video URL": "តំណវីដេអូ", "Sharing title": "ចំណងជើងចែករំលែក", "Link label": "អត្ថបទតំណ", "Link URL": "តំណភ្ជាប់", "Link ID": "លេខសម្គាល់តំណ", "Footer text": "អត្ថបទផ្នែកខាងក្រោម", "Bank image URL": "តំណរូបភាពធនាគារ", "About page": "ទំព័រអំពីហាង", "Terms page": "ទំព័រលក្ខខណ្ឌ", "Privacy page": "ទំព័រឯកជនភាព", "Deposit help": "ការណែនាំបញ្ចូលប្រាក់", "Product translations": "ការបកប្រែទំនិញ", "Product translation": "ការបកប្រែទំនិញ", "Translated product name": "ឈ្មោះទំនិញបកប្រែ", "Translated product details": "ព័ត៌មានទំនិញបកប្រែ", "Translated description": "ការពិពណ៌នាបកប្រែ", "Tutorial URL": "តំណការណែនាំ", "Page size": "ចំនួនក្នុងមួយទំព័រ", Offset: "ទីតាំងទំព័រ", Customer: "អតិថិជន", "Adjustment in cents": "ចំនួនកែសមតុល្យជាសេន", Reason: "មូលហេតុ", Order: "ការបញ្ជាទិញ", "Inventory item": "ទំនិញក្នុងស្តុក",
  Name: "ឈ្មោះ", Password: "ពាក្យសម្ងាត់", Product: "ទំនិញ", Quantity: "ចំនួន", Months: "ចំនួនខែ", "Request ID": "លេខសម្គាល់សំណើ", "Product name": "ឈ្មោះទំនិញ", "Product ID": "លេខសម្គាល់ទំនិញ", Region: "តំបន់", "Price in cents": "តម្លៃជាសេន", "Lifetime price in cents": "តម្លៃអចិន្ត្រៃយ៍ជាសេន", "Lifetime price": "តម្លៃអចិន្ត្រៃយ៍", Description: "ការពិពណ៌នា", Details: "ព័ត៌មានលម្អិត", "Sort order": "លំដាប់បង្ហាញ", "Image URL": "តំណរូបភាព", Settings: "ការកំណត់", "Store name": "ឈ្មោះហាង", Announcement: "សេចក្ដីជូនដំណឹង", Notice: "សេចក្ដីណែនាំ", "Payment name": "ឈ្មោះអ្នកទទួលប្រាក់", "Payment account": "គណនីទូទាត់", "QR image URL": "តំណរូបភាព QR", Amount: "ចំនួនទឹកប្រាក់", "Amount in cents": "ចំនួនទឹកប្រាក់ជាសេន", Reference: "លេខយោង", "Payment reference": "លេខយោងការទូទាត់", Subject: "ប្រធានបទ", Message: "សារ", Reply: "ចម្លើយតប", "Top-up ID": "លេខសម្គាល់សំណើបញ្ចូលប្រាក់", "Ticket ID": "លេខសម្គាល់សំណើជំនួយ", Note: "កំណត់សម្គាល់", Stock: "ស្តុក", "Number of months": "ចំនួនខែ", "Top-up amount in cents": "ចំនួនទឹកប្រាក់បញ្ចូលជាសេន", "Order total": "តម្លៃសរុប",
};

export function localizeMessage(message: string, language: Language): string {
  if (language === "en") return englishMessages.get(message) || message;
  if (messages[message]) return messages[message];
  const productActivity = message.match(/^(Created|Updated|Archived) product: (.+)$/);
  if (productActivity) return `${productActivity[1] === "Created" ? "បានបង្កើតទំនិញ" : productActivity[1] === "Updated" ? "បានកែទំនិញ" : "បានលាក់ទំនិញ"}៖ ${productActivity[2]}`;
  const inventoryActivity = message.match(/^Imported (\d+) demo inventory item\(s\)$/);
  if (inventoryActivity) return `បានបញ្ចូលស្តុកសាកល្បង ${inventoryActivity[1]} ឯកតា`;
  if (message.startsWith("Removed unsold inventory from product ")) return `បានដកស្តុកមិនទាន់លក់ពីទំនិញ ${message.slice(37)}`;
  if (message.startsWith("Adjusted demo wallet ")) return `បានកែសមតុល្យសាកល្បង ${message.slice(21)}`;
  if (message.startsWith("Cancelled and refunded demo order: ")) return `បានលុបចោលការបញ្ជាទិញ និងសងសមតុល្យសាកល្បង៖ ${message.slice(34)}`;
  const characters = message.match(/^(.+) must contain (\d+)[–-](\d+) characters\.$/);
  if (characters) return `${fieldNames[characters[1]] || characters[1]}ត្រូវមានពី ${characters[2]} ដល់ ${characters[3]} តួអក្សរ។`;
  const numeric = message.match(/^(.+) must be a whole number (?:from|between) (-?\d+) (?:to|and) (-?\d+)\.$/);
  if (numeric) return `${fieldNames[numeric[1]] || numeric[1]}ត្រូវជាចំនួនគត់ពី ${numeric[2]} ដល់ ${numeric[3]}។`;
  const required = message.match(/^(.+) is required\.$/);
  if (required) return `សូមបញ្ចូល${fieldNames[required[1]] || required[1]}។`;
  const invalid = message.match(/^(.+) is invalid\.$/);
  if (invalid) return `${fieldNames[invalid[1]] || invalid[1]}មិនត្រឹមត្រូវ។`;
  const flag = message.match(/^(.+) must be true or false\.$/);
  if (flag) return `សូមជ្រើសរើសបើក ឬបិទសម្រាប់ ${fieldNames[flag[1]] || flag[1]}។`;
  const stock = message.match(/^Only (\d+) items remain in preview stock\.$/);
  if (stock) return `ស្តុកសាកល្បងនៅសល់តែ ${stock[1]} ប៉ុណ្ណោះ។`;
  return message;
}
