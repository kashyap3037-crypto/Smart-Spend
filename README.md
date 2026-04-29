# Smart Spend

Smart Spend is a comprehensive, modern personal expense tracker and financial dashboard designed to help you track your income and expenses seamlessly.

## Features

- **Intuitive Dashboard:** View your total balance, income, and expenses at a glance.
- **Categorized Tracking:** Assign categories to your transactions with visually distinct icons.
- **Visual Analytics:** Understand your spending habits with interactive charts (Weekly Trend and Category Breakdown) powered by Chart.js.
- **Financial Health Score:** Get a quick evaluation of your financial health based on your savings rate.
- **Transaction History:** Search, filter, and review past transactions easily.
- **Export & Import Data:** Secure your data by exporting reports to PDF (via jsPDF) or importing/exporting raw JSON data.
- **Split Expenses:** Easily split expenses with friends or family directly within the app.
- **Progressive Web App (PWA):** Installable on devices and works smoothly with an app-like experience.
- **Dark Mode Support:** Toggle between light and dark themes for comfortable viewing in any environment.
- **Multi-Currency Support:** Effortlessly switch between USD, EUR, and INR.

## Technologies Used

- **HTML5 & CSS3:** Semantic structure with custom CSS properties for a modern, responsive UI.
- **JavaScript (Vanilla):** For all application logic, dynamic DOM manipulation, and `localStorage` persistence.
- **Chart.js:** For rendering weekly trends and category distribution charts.
- **jsPDF & jsPDF-AutoTable:** For generating structured, downloadable PDF transaction reports.
- **FontAwesome:** For rich iconography across the application.

## Getting Started

### Prerequisites

No build tools or active backend servers are strictly required to run the core features. All you need is a modern web browser.

### Installation & Usage

1. **Clone or Download the Repository:**
   Download the project files to your local machine.

2. **Open the App:**
   Navigate to the project directory and open `index.html` in your web browser.

3. **Login:**
   Use the built-in demo credentials to explore the application:
   - **Email:** `demo@smartspend.app`
   - **Password:** `Spend@2024`

## Local Development & PWA Features

Since this project utilizes a Service Worker (`sw.js`) and fetches a `manifest.json` for PWA functionality, you need to serve the files over a local web server to fully experience the installability and offline features. 

You can use simple servers like **Live Server** in VS Code, or Python's built-in HTTP server:

```bash
# Using Python 3
python -m http.server 8000
```
Then visit `http://localhost:8000` in your browser.
