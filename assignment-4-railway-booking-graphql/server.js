const express = require('express');
const { graphqlHTTP } = require('express-graphql');
const {
  GraphQLSchema,
  GraphQLObjectType,
  GraphQLInputObjectType,
  GraphQLEnumType,
  GraphQLID,
  GraphQLString,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull
} = require('graphql');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- In-Memory Relational Data Store ----------

const trains = [
  {
    id: '1',
    trainNumber: '12952',
    name: 'Mumbai Tejas Rajdhani',
    source: 'Delhi',
    destination: 'Mumbai',
    availableSeats: 5
  },
  {
    id: '2',
    trainNumber: '12302',
    name: 'Howrah Rajdhani Express',
    source: 'Delhi',
    destination: 'Kolkata',
    availableSeats: 3
  },
  {
    id: '3',
    trainNumber: '22436',
    name: 'Vande Bharat Express',
    source: 'Delhi',
    destination: 'Varanasi',
    availableSeats: 0 // Useful for testing sold-out booking validation
  },
  {
    id: '4',
    trainNumber: '12004',
    name: 'Lucknow Shatabdi',
    source: 'Delhi',
    destination: 'Lucknow',
    availableSeats: 8
  },
  {
    id: '5',
    trainNumber: '12138',
    name: 'Punjab Mail',
    source: 'Delhi',
    destination: 'Mumbai',
    availableSeats: 2
  }
];

let nextPassengerId = 3;
const passengers = [
  { id: '1', name: 'Harsh Aggarwal', age: 21 },
  { id: '2', name: 'Ananya Sharma', age: 23 }
];

let nextPnrCounter = 100002;
const bookings = [
  {
    pnr: 'PNR100001',
    trainId: '1',
    passengerId: '1',
    seatClass: 'AC_3',
    status: 'CONFIRMED'
  }
];

// ---------- GraphQL Types & Enums ----------

const SeatClassEnum = new GraphQLEnumType({
  name: 'SeatClass',
  description: 'Available travel seat classes on a train',
  values: {
    SLEEPER: { value: 'SLEEPER' },
    AC_3: { value: 'AC_3' },
    AC_2: { value: 'AC_2' }
  }
});

const TrainType = new GraphQLObjectType({
  name: 'Train',
  description: 'Represents a railway train and its live seat count',
  fields: () => ({
    id: { type: new GraphQLNonNull(GraphQLID) },
    trainNumber: { type: new GraphQLNonNull(GraphQLString) },
    name: { type: new GraphQLNonNull(GraphQLString) },
    source: { type: new GraphQLNonNull(GraphQLString) },
    destination: { type: new GraphQLNonNull(GraphQLString) },
    availableSeats: { type: new GraphQLNonNull(GraphQLInt) }
  })
});

const PassengerType = new GraphQLObjectType({
  name: 'Passenger',
  description: 'Represents a railway passenger with nested bookings',
  fields: () => ({
    id: { type: new GraphQLNonNull(GraphQLID) },
    name: { type: new GraphQLNonNull(GraphQLString) },
    age: { type: new GraphQLNonNull(GraphQLInt) },
    bookings: {
      type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(BookingType))),
      resolve: (passenger) =>
        bookings.filter((booking) => booking.passengerId === passenger.id)
    }
  })
});

const BookingType = new GraphQLObjectType({
  name: 'Booking',
  description: 'Represents a ticket booking linked to a Train and Passenger',
  fields: () => ({
    pnr: { type: new GraphQLNonNull(GraphQLString) },
    seatClass: { type: new GraphQLNonNull(SeatClassEnum) },
    status: { type: new GraphQLNonNull(GraphQLString) },
    train: {
      type: new GraphQLNonNull(TrainType),
      resolve: (booking) => trains.find((train) => train.id === booking.trainId)
    },
    passenger: {
      type: new GraphQLNonNull(PassengerType),
      resolve: (booking) =>
        passengers.find((passenger) => passenger.id === booking.passengerId)
    }
  })
});

const BookingInputType = new GraphQLInputObjectType({
  name: 'BookingInput',
  description: 'Input required to book a railway ticket',
  fields: {
    trainId: { type: new GraphQLNonNull(GraphQLID) },
    passengerId: { type: GraphQLID },
    passengerName: { type: GraphQLString },
    passengerAge: { type: GraphQLInt },
    seatClass: { type: new GraphQLNonNull(SeatClassEnum) }
  }
});

// ---------- Root Query ----------

const RootQueryType = new GraphQLObjectType({
  name: 'Query',
  fields: {
    searchTrains: {
      type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(TrainType))),
      description: 'Filter trains by source and destination and check live seat counts',
      args: {
        source: { type: GraphQLString },
        destination: { type: GraphQLString }
      },
      resolve: (_, { source, destination }) => {
        return trains.filter((train) => {
          const matchesSource =
            !source || train.source.toLowerCase() === source.trim().toLowerCase();
          const matchesDestination =
            !destination ||
            train.destination.toLowerCase() === destination.trim().toLowerCase();
          return matchesSource && matchesDestination;
        });
      }
    },
    bookingByPNR: {
      type: BookingType,
      description: 'Fetch a ticket booking by PNR with nested train and passenger details',
      args: {
        pnr: { type: new GraphQLNonNull(GraphQLString) }
      },
      resolve: (_, { pnr }) => {
        const normalizedPnr = pnr.trim().toUpperCase();
        const booking = bookings.find((item) => item.pnr.toUpperCase() === normalizedPnr);
        if (!booking) {
          throw new Error(`No booking found with PNR "${normalizedPnr}".`);
        }
        return booking;
      }
    },
    trains: {
      type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(TrainType))),
      description: 'List all available trains',
      resolve: () => trains
    },
    passengers: {
      type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(PassengerType))),
      description: 'List all passengers and their bookings',
      resolve: () => passengers
    },
    bookings: {
      type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(BookingType))),
      description: 'List all bookings',
      resolve: () => bookings
    }
  }
});

// ---------- Root Mutation ----------

const RootMutationType = new GraphQLObjectType({
  name: 'Mutation',
  fields: {
    bookTicket: {
      type: new GraphQLNonNull(BookingType),
      description: 'Validate seat availability, deduct a seat, and generate a PNR',
      args: {
        input: { type: new GraphQLNonNull(BookingInputType) }
      },
      resolve: (_, { input }) => {
        const train = trains.find((item) => item.id === String(input.trainId));
        if (!train) {
          throw new Error(`Train with ID "${input.trainId}" does not exist.`);
        }

        if (train.availableSeats <= 0) {
          throw new Error(
            `Booking failed: No seats available on ${train.name} (${train.trainNumber}).`
          );
        }

        let passenger = null;

        if (input.passengerId) {
          passenger = passengers.find(
            (item) => item.id === String(input.passengerId)
          );
          if (!passenger) {
            throw new Error(`Passenger with ID "${input.passengerId}" was not found.`);
          }
        } else {
          if (
            typeof input.passengerName !== 'string' ||
            input.passengerName.trim() === ''
          ) {
            throw new Error(
              'Provide either an existing passengerId or a non-empty passengerName.'
            );
          }
          if (
            typeof input.passengerAge !== 'number' ||
            !Number.isInteger(input.passengerAge) ||
            input.passengerAge <= 0
          ) {
            throw new Error('passengerAge must be a positive integer for a new passenger.');
          }

          passenger = {
            id: String(nextPassengerId++),
            name: input.passengerName.trim(),
            age: input.passengerAge
          };
          passengers.push(passenger);
        }

        // Deduct one seat and generate a unique PNR
        train.availableSeats -= 1;
        const newBooking = {
          pnr: `PNR${nextPnrCounter++}`,
          trainId: train.id,
          passengerId: passenger.id,
          seatClass: input.seatClass,
          status: 'CONFIRMED'
        };

        bookings.push(newBooking);
        return newBooking;
      }
    },
    cancelTicket: {
      type: new GraphQLNonNull(BookingType),
      description: 'Cancel an existing booking and restore the train seat count',
      args: {
        pnr: { type: new GraphQLNonNull(GraphQLString) }
      },
      resolve: (_, { pnr }) => {
        const normalizedPnr = pnr.trim().toUpperCase();
        const booking = bookings.find((item) => item.pnr.toUpperCase() === normalizedPnr);
        if (!booking) {
          throw new Error(`Cannot cancel: no booking found with PNR "${normalizedPnr}".`);
        }

        if (booking.status === 'CANCELLED') {
          throw new Error(`Booking "${normalizedPnr}" is already cancelled.`);
        }

        const train = trains.find((item) => item.id === booking.trainId);
        booking.status = 'CANCELLED';
        if (train) {
          train.availableSeats += 1;
        }

        return booking;
      }
    }
  }
});

const schema = new GraphQLSchema({
  query: RootQueryType,
  mutation: RootMutationType
});

app.get('/', (req, res) => {
  res.json({
    message: 'Railway Ticket Booking GraphQL API is running.',
    graphiql: `http://localhost:${PORT}/graphql`
  });
});

app.use(
  '/graphql',
  graphqlHTTP({
    schema,
    graphiql: true,
    customFormatErrorFn: (error) => ({
      message: error.message,
      locations: error.locations,
      path: error.path
    })
  })
);

app.listen(PORT, () => {
  console.log(`Railway Ticket Booking GraphQL API running at http://localhost:${PORT}/graphql`);
});
