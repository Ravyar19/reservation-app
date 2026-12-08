const fs = require("fs");
const path = require("path");
const { google } = require("googleapis");

// Service account credentials come from (first match wins):
//   1. GOOGLE_CREDENTIALS            - the whole JSON key file as one line (for hosting, e.g. Vercel)
//   2. GOOGLE_CLIENT_EMAIL + GOOGLE_PRIVATE_KEY
//   3. credentials.json in the project root (local development only, never commit it)
function loadCredentials() {
  if (process.env.GOOGLE_CREDENTIALS) {
    const creds = JSON.parse(process.env.GOOGLE_CREDENTIALS);
    return { email: creds.client_email, key: creds.private_key };
  }

  if (process.env.GOOGLE_CLIENT_EMAIL && process.env.GOOGLE_PRIVATE_KEY) {
    return {
      email: process.env.GOOGLE_CLIENT_EMAIL,
      // Env vars usually store the key's line breaks as literal "\n"
      key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    };
  }

  const file = path.join(process.cwd(), "credentials.json");
  if (fs.existsSync(file)) {
    const creds = JSON.parse(fs.readFileSync(file, "utf8"));
    return { email: creds.client_email, key: creds.private_key };
  }

  throw new Error(
    "Google credentials not found: set GOOGLE_CREDENTIALS (or GOOGLE_CLIENT_EMAIL and GOOGLE_PRIVATE_KEY), or add credentials.json"
  );
}

const SPREADSHEET_ID =
  process.env.GOOGLE_SHEET_ID || "1QXf8JSNgqEY-dcpdPih5Co7sNXE0X4W30vZ8RwSfAMY";

let sheets;
function getSheetsClient() {
  if (!sheets) {
    const { email, key } = loadCredentials();
    const jwtClient = new google.auth.JWT({
      email,
      key,
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    sheets = google.sheets({ version: "v4", auth: jwtClient });
  }
  return sheets;
}

async function getSheetValues(range) {
  const { data } = await getSheetsClient().spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range,
  });

  return data.values;
}

async function updateSheetValues(range, values) {
  console.log(`Updating sheet values: Range: ${range}, Values:`, values);

  const response = await getSheetsClient().spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range,
    valueInputOption: "RAW",
    requestBody: {
      values,
    },
  });

  console.log("Update sheet response:", response.data);
  return response.data;
}

module.exports = { getSheetValues, updateSheetValues };
