# Assignment 4: Railway Ticket Booking GraphQL API

A multi-relational GraphQL API built with **Express.js** and **express-graphql** to manage trains, passengers, and ticket bookings with nested resolvers, enums, and seat-availability validation. GraphiQL is enabled at `/graphql`.

## Setup & Run

```bash
npm install
npm start
```

Open `http://localhost:3000/graphql` in your browser to use the interactive GraphiQL explorer.

## Schema Overview

- **Enum `SeatClass`**: `SLEEPER`, `AC_3`, `AC_2`
- **Type `Train`**: `id`, `trainNumber`, `name`, `source`, `destination`, `availableSeats`
- **Type `Passenger`**: `id`, `name`, `age`, `bookings` (nested)
- **Type `Booking`**: `pnr`, `train` (nested), `passenger` (nested), `seatClass`, `status`
- **Input `BookingInput`**: `trainId`, `passengerId` (optional), `passengerName` (optional), `passengerAge` (optional), `seatClass`

## Sample Queries & Mutations

### 1. Search Trains by Route

```graphql
query {
  searchTrains(source: "Delhi", destination: "Mumbai") {
    id
    trainNumber
    name
    availableSeats
  }
}
```

### 2. Fetch Nested Booking by PNR

```graphql
query {
  bookingByPNR(pnr: "PNR100001") {
    pnr
    seatClass
    status
    train {
      trainNumber
      name
      availableSeats
    }
    passenger {
      name
      age
      bookings {
        pnr
        status
      }
    }
  }
}
```

### 3. Book a Ticket (Existing or New Passenger)

```graphql
mutation {
  bookTicket(input: {
    trainId: "1"
    passengerName: "Rohan Verma"
    passengerAge: 25
    seatClass: AC_2
  }) {
    pnr
    status
    seatClass
    train {
      name
      availableSeats
    }
    passenger {
      id
      name
    }
  }
}
```

### 4. Test Sold-Out Validation Error (`trainId: "3"` has 0 seats)

```graphql
mutation {
  bookTicket(input: {
    trainId: "3"
    passengerId: "1"
    seatClass: AC_3
  }) {
    pnr
  }
}
```

### 5. Cancel a Ticket and Restore Seat Count

```graphql
mutation {
  cancelTicket(pnr: "PNR100001") {
    pnr
    status
    train {
      name
      availableSeats
    }
  }
}
```
