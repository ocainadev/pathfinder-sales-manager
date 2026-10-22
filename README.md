# Pathfinder Sales Manager

Pathfinder Sales Manager is a lightweight web application developed to assist Pathfinder Club events and activities by simplifying the registration and control of snack and beverage sales.

The application allows organizers to record sales, track purchases made by each participant, and monitor the total revenue generated during an event. All information is stored locally in the browser, making the system easy to use without requiring a server or database.

Designed for camps, fundraisers, social events, and club gatherings, the project focuses on providing a practical and accessible solution for managing sales and participant accounts.

## Features

- Launch quick sales without a customer (posted straight to the cash total)
- Open a tab (comanda) for a participant and add items over time
- Add one-off items with a custom price (e.g., leftover massa), including to existing comandas
- Register new customers on the fly
- Review all open comandas from the dashboard
- Open a comanda to edit items and settle it later
- Track individual consumption
- Calculate totals automatically
- View overall revenue summaries
- Store data locally using browser Local Storage
- Simple and responsive interface

## Technologies

- HTML5
- CSS3
- JavaScript
- Browser Local Storage

## How It Works

The application maintains a list of available products and allows organizers to:

1. Launch a sale from the **Nova venda** screen.
2. Choose between a **quick sale** (no customer, added directly to the cash total) or a **comanda** (a customer tab).
3. Register a new customer when needed and add the desired items.
4. Use **Valor personalizado** to add an item with its own description, unit price, and quantity (for example, leftover massa).
5. Finalize the sale. Quick sales go straight to the cash total; comanda sales stay in the customer's open tab.
6. Open any comanda from the dashboard to adjust items or add custom-value items.
7. Give a comanda its **baixa** (settle it), which adds its items to the cash total and closes the tab.

All calculations are performed automatically and updated in real time.

## Running the Project

Clone the repository and open the main file in your browser:

```bash
git clone https://github.com/your-username/pathfinder-sales-manager.git
```

Then open:

```text
index.html
```

No installation, database, or server configuration is required.

## Purpose

This project was created to support Pathfinder Club activities by providing a simple way to manage food and beverage sales during events, helping organizers keep accurate records and reduce manual calculations.
