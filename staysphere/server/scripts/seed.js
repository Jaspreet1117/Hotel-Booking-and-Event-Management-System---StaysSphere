const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Review = require('../models/Review');

//
const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    console.error('❌ MONGODB_URI is not set. Please create a .env file in the server/ folder.');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ Connected to MongoDB for seeding...');
};

const addDays = (days) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
};

const properties = [
  {
    title: 'The Grand Rajputana Palace',
    type: 'Hotel',
    description:
      'Experience royal Rajasthani hospitality at its finest. This magnificent heritage hotel features stunning architecture, intricate frescoes, and courtyards that transport you to the golden era of the Maharajas.',
    city: 'Jaipur',
    address: 'Civil Lines, Jaipur, Rajasthan 302006',
    location: { state: 'Rajasthan', country: 'India', pincode: '302006' },
    policies: { checkInTime: '14:00', checkOutTime: '11:00', cancellationPolicy: 'Flexible' },
    images: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
      'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800&q=80',
    ],
    amenities: ['Free WiFi', 'Swimming Pool', 'Spa', 'Restaurant', 'Bar', 'Air Conditioning', 'Room Service', 'Parking'],
    basePrice: 8500,
    maxGuests: 3,
    rating: 4.8,
    isFeatured: true,
  },
  {
    title: 'Azure Sky Boutique Hotel',
    type: 'Hotel',
    description:
      'A contemporary boutique hotel in the heart of South Delhi offering sleek modern rooms with all amenities. Perfect for business and leisure travellers seeking a central location.',
    city: 'Delhi',
    address: 'Greater Kailash I, New Delhi, Delhi 110048',
    location: { state: 'Delhi', country: 'India', pincode: '110048' },
    policies: { checkInTime: '13:00', checkOutTime: '11:00', cancellationPolicy: 'Flexible' },
    images: [
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&q=80',
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80',
    ],
    amenities: ['Free WiFi', 'Gym', 'Restaurant', 'Air Conditioning', 'Conference Room', 'Laundry', 'Airport Transfer'],
    basePrice: 5500,
    maxGuests: 2,
    rating: 4.5,
    isFeatured: true,
  },
  {
    title: 'Sunset Cove Beach Villa',
    type: 'Villa',
    description:
      'Wake up to the sound of waves and stunning sunsets from this private beachfront villa in North Goa. Features a private pool, lush tropical garden, outdoor dining area, and direct beach access.',
    city: 'Goa',
    address: 'Candolim Beach Road, Candolim, Goa 403515',
    location: { state: 'Goa', country: 'India', pincode: '403515' },
    policies: { checkInTime: '15:00', checkOutTime: '11:00', cancellationPolicy: 'Moderate' },
    images: [
      'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=800&q=80',
      'https://images.unsplash.com/photo-1602343168117-bb8a12d7c180?w=800&q=80',
    ],
    amenities: ['Private Pool', 'Beach Access', 'Free WiFi', 'BBQ', 'Kitchen', 'Air Conditioning', 'Outdoor Shower', 'Parking'],
    basePrice: 14000,
    maxGuests: 8,
    rating: 4.9,
    isFeatured: true,
  },
  {
    title: 'Snow Peak Mountain Resort',
    type: 'Resort',
    description:
      'Nestled amidst the snow-capped Himalayas, Snow Peak offers a magical mountain retreat with breathtaking views, cozy wooden chalets, and a fully equipped spa.',
    city: 'Manali',
    address: 'Old Manali Road, Manali, Himachal Pradesh 175131',
    location: { state: 'Himachal Pradesh', country: 'India', pincode: '175131' },
    policies: { checkInTime: '14:00', checkOutTime: '10:00', cancellationPolicy: 'Flexible' },
    images: [
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&q=80',
      'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=800&q=80',
    ],
    amenities: ['Spa', 'Fireplace', 'Free WiFi', 'Restaurant', 'Adventure Sports', 'Bonfire', 'Heated Rooms', 'Parking'],
    basePrice: 6800,
    maxGuests: 4,
    rating: 4.7,
    isFeatured: true,
  },
  {
    title: 'The Harbour View Hotel',
    type: 'Hotel',
    description:
      'A premium high-rise hotel in Colaba offering spectacular views of the Arabian Sea and the Gateway of India. Experience world-class dining and a rooftop infinity pool.',
    city: 'Mumbai',
    address: 'Colaba Causeway, Mumbai, Maharashtra 400005',
    location: { state: 'Maharashtra', country: 'India', pincode: '400005' },
    policies: { checkInTime: '14:00', checkOutTime: '12:00', cancellationPolicy: 'Moderate' },
    images: [
      'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=800&q=80',
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=800&q=80',
    ],
    amenities: ['Rooftop Pool', 'Sea View', 'Spa', 'Fine Dining', 'Bar', 'Free WiFi', 'Butler Service', 'Concierge'],
    basePrice: 12000,
    maxGuests: 2,
    rating: 4.8,
    isFeatured: true,
  },
  {
    title: 'Punjabi Heritage Haveli',
    type: 'Homestay',
    description:
      'Stay in an authentic restored haveli in the heart of Chandigarh. Experience warm Punjabi hospitality with home-cooked meals, guided city tours, and a cozy family atmosphere.',
    city: 'Chandigarh',
    address: 'Sector 22-B, Chandigarh, Punjab 160022',
    location: { state: 'Chandigarh', country: 'India', pincode: '160022' },
    policies: { checkInTime: '12:00', checkOutTime: '11:00', cancellationPolicy: 'Flexible' },
    images: [
      'https://images.unsplash.com/photo-1587381420270-3e1a5b9e6904?w=800&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80',
    ],
    amenities: ['Home-cooked Meals', 'Free WiFi', 'Laundry', 'City Tours', 'Parking', 'Air Conditioning', 'Garden'],
    basePrice: 2800,
    maxGuests: 4,
    rating: 4.6,
    isFeatured: false,
  },
  {
    title: 'Udaipur Lake Palace Retreat',
    type: 'Resort',
    description:
      'Perched on the banks of the picturesque Lake Pichola, this elegant resort offers stunning lake views from every room, boat rides, and an Ayurvedic spa.',
    city: 'Udaipur',
    address: 'Lake Palace Road, Udaipur, Rajasthan 313001',
    location: { state: 'Rajasthan', country: 'India', pincode: '313001' },
    policies: { checkInTime: '14:00', checkOutTime: '11:00', cancellationPolicy: 'Moderate' },
    images: [
      'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&q=80',
      'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=800&q=80',
    ],
    amenities: ['Lake View', 'Boat Rides', 'Ayurvedic Spa', 'Restaurant', 'Free WiFi', 'Swimming Pool', 'Room Service'],
    basePrice: 9500,
    maxGuests: 2,
    rating: 4.9,
    isFeatured: false,
  },
  {
    title: 'Backpackers Hub Hostel',
    type: 'Hostel',
    description:
      "A vibrant and affordable hostel in Varanasi's old city, steps away from the famous Ghats. Meet fellow travellers in our common lounge and enjoy our rooftop café.",
    city: 'Varanasi',
    address: 'Assi Ghat, Varanasi, Uttar Pradesh 221005',
    location: { state: 'Uttar Pradesh', country: 'India', pincode: '221005' },
    policies: { checkInTime: '13:00', checkOutTime: '10:00', cancellationPolicy: 'Flexible' },
    images: [
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800&q=80',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80',
    ],
    amenities: ['Free WiFi', 'Common Kitchen', 'Rooftop Café', 'Locker Storage', 'Laundry', 'Tour Desk', '24/7 Reception'],
    basePrice: 800,
    maxGuests: 1,
    rating: 4.3,
    isFeatured: false,
  },
  {
    title: 'The Spice Garden Apartment',
    type: 'Apartment',
    description:
      "A fully furnished luxury apartment in Bangalore's tech hub, ideal for extended stays and business travellers. Features a full kitchen and high-speed internet.",
    city: 'Bangalore',
    address: 'Koramangala 6th Block, Bangalore, Karnataka 560095',
    location: { state: 'Karnataka', country: 'India', pincode: '560095' },
    policies: { checkInTime: '14:00', checkOutTime: '11:00', cancellationPolicy: 'Flexible' },
    images: [
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80',
    ],
    amenities: ['Full Kitchen', 'High-Speed WiFi', 'Washing Machine', 'Smart TV', 'Air Conditioning', 'Gym Access', 'Parking'],
    basePrice: 3500,
    maxGuests: 4,
    rating: 4.4,
    isFeatured: false,
  },
  {
    title: 'Royal Gardens Event & Banquet',
    type: 'Event Venue',
    description:
      'An opulent event venue set within 5 acres of landscaped gardens in Hyderabad. Perfect for weddings, corporate events, and conferences up to 500 guests.',
    city: 'Hyderabad',
    address: 'Banjara Hills Road No. 12, Hyderabad, Telangana 500034',
    location: { state: 'Telangana', country: 'India', pincode: '500034' },
    policies: { checkInTime: '09:00', checkOutTime: '23:00', cancellationPolicy: 'Strict' },
    images: [
      'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800&q=80',
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800&q=80',
    ],
    amenities: ['Banquet Halls', 'Catering', 'Valet Parking', 'AV Equipment', 'Floral Arrangements', 'Bridal Suite', 'DJ Setup'],
    basePrice: 75000,
    maxGuests: 500,
    rating: 4.7,
    isFeatured: true,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      Property.deleteMany({}),
      Booking.deleteMany({}),
      Review.deleteMany({}),
    ]);
    console.log('🗑️  Cleared existing data');

    const adminUser = await User.create({
      name: 'Admin StaySphere',
      email: 'admin@staysphere.com',
      password: 'admin123',
      role: 'admin',
      phone: '+91 98765 00000',
    });

    const demoUser = await User.create({
      name: 'Demo User',
      email: 'demo@staysphere.com',
      password: 'demo1234',
      role: 'user',
      phone: '+91 98765 11111',
    });

    const guestUser = await User.create({
      name: 'Ananya Verma',
      email: 'ananya@staysphere.com',
      password: 'password123',
      role: 'user',
      phone: '+91 98201 44556',
    });
    console.log('✅ Seeded 3 users (admin + 2 guests)');

    const createdProperties = await Property.insertMany(
      properties.map((p) => ({ ...p, createdBy: adminUser._id }))
    );
    console.log(`✅ Seeded ${createdProperties.length} properties`);

    const bookings = [
      {
        bookingReference: 'SS-SEED-0001',
        userId: demoUser._id,
        propertyId: createdProperties[0]._id,
        propertyName: createdProperties[0].title,
        guestName: demoUser.name,
        guestEmail: demoUser.email,
        checkIn: addDays(14),
        checkOut: addDays(17),
        guests: 2,
        priceBreakdown: { nightlyRate: 8500, nights: 3, subtotal: 25500, taxes: 3060 },
        totalAmount: 28560,
        status: 'confirmed',
        paymentStatus: 'paid',
        paymentMethod: 'Card',
        isDemo: false,
      },
      {
        bookingReference: 'SS-SEED-0002',
        userId: demoUser._id,
        propertyId: createdProperties[2]._id,
        propertyName: createdProperties[2].title,
        guestName: demoUser.name,
        guestEmail: demoUser.email,
        checkIn: addDays(30),
        checkOut: addDays(34),
        guests: 5,
        priceBreakdown: { nightlyRate: 14000, nights: 4, subtotal: 56000, taxes: 6720 },
        totalAmount: 62720,
        status: 'pending',
        paymentStatus: 'unpaid',
        paymentMethod: 'PayAtHotel',
        isDemo: false,
      },
      {
        bookingReference: 'SS-SEED-0003',
        userId: guestUser._id,
        propertyId: createdProperties[4]._id,
        propertyName: createdProperties[4].title,
        guestName: guestUser.name,
        guestEmail: guestUser.email,
        checkIn: addDays(7),
        checkOut: addDays(10),
        guests: 2,
        priceBreakdown: { nightlyRate: 12000, nights: 3, subtotal: 36000, taxes: 4320 },
        totalAmount: 40320,
        status: 'confirmed',
        paymentStatus: 'paid',
        paymentMethod: 'Card',
        isDemo: false,
      },
    ];

    await Booking.insertMany(bookings);
    console.log(`✅ Seeded ${bookings.length} bookings`);

    // Seed reviews via Review.create so Mongoose post('save') updates property ratings
    const sampleReviews = [
      {
        propertyId: createdProperties[0]._id,
        userId: demoUser._id,
        rating: 5,
        title: 'Royal heritage stay!',
        comment: 'Impeccable courtyard dining, helpful concierge, and spotless rooms.',
      },
      {
        propertyId: createdProperties[0]._id,
        userId: guestUser._id,
        rating: 5,
        title: 'Unforgettable Jaipur trip',
        comment: 'The morning breakfast and pool area made our weekend getaway truly special.',
      },
      {
        propertyId: createdProperties[2]._id,
        userId: demoUser._id,
        rating: 5,
        title: 'Direct beach access is unbeatable',
        comment: 'Loved the private pool and sunset views from the terrace.',
      },
      {
        propertyId: createdProperties[4]._id,
        userId: guestUser._id,
        rating: 5,
        title: 'Best sea view in Colaba',
        comment: 'Rooftop infinity pool at dusk is worth every rupee.',
      },
    ];

    for (const r of sampleReviews) {
      await Review.create(r);
    }
    console.log(`✅ Seeded ${sampleReviews.length} reviews`);

    console.log('\n🎉 Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }
};

seedDatabase();
