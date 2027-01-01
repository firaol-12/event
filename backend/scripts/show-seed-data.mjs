/**
 * Shows what demo data will be seeded into the database
 * (without actually seeding it)
 */
console.log('📦 Demo Data Overview\n');

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('👥 USERS (3)');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('Customer:  hanna@demo.elite-events.dev');
console.log('Organizer: abel@demo.elite-events.dev');
console.log('Admin:     admin@demo.elite-events.dev');
console.log('Password:  elite-events-demo1 (all accounts)\n');

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('🏢 ORGANIZERS (2)');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('• Ethiopian Music Foundation (approved)');
console.log('• TechMeetup Addis (pending approval)\n');

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('🎉 EVENTS (10)');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
const events = [
  { title: 'Addis Jazz Night', date: 'Jan 16, 2027', venue: 'Fendika Cultural Center, Addis Ababa', price: '650 ETB', category: 'Music' },
  { title: 'DevFest Addis 2027', date: 'Feb 22, 2027', venue: 'Skylight Hotel, Addis Ababa', price: 'Free', category: 'Technology' },
  { title: 'Enkutatash Music Festival', date: 'Sep 11, 2027', venue: 'Meskel Square, Addis Ababa', price: '850 ETB', category: 'Music' },
  { title: 'Timkat in Gondar', date: 'Jan 19, 2027', venue: 'Gondar', price: 'Free', category: 'Cultural' },
  { title: 'Irreecha 2027', date: 'Oct 3, 2027', venue: 'Hora Finfinne, Bishoftu', price: 'Free', category: 'Cultural' },
  { title: 'Addis Food Festival', date: 'Mar 15, 2027', venue: 'Meskel Square, Addis Ababa', price: '300 ETB', category: 'Food & Drink' },
  { title: 'Ethiopian Coffee Ceremony Workshop', date: 'Apr 5, 2027', venue: 'Tomoca Coffee, Addis Ababa', price: '250 ETB', category: 'Workshop' },
  { title: 'Lalibela Rock Art Tour', date: 'May 10, 2027', venue: 'Lalibela', price: '2500 ETB', category: 'Cultural' },
  { title: 'Addis Startup Summit', date: 'Jun 18, 2027', venue: 'Sheraton Addis, Addis Ababa', price: '1200 ETB', category: 'Business' },
  { title: 'Addis Marathon 2027', date: 'Nov 21, 2027', venue: 'Starts at Meskel Square, Addis Ababa', price: '500 ETB', category: 'Sports' },
];

events.forEach((e, i) => {
  console.log(`${i + 1}. ${e.title}`);
  console.log(`   📅 ${e.date} • 📍 ${e.venue}`);
  console.log(`   💰 ${e.price} • 🏷️  ${e.category}\n`);
});

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('📦 ADDITIONAL DATA');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('• 2 sample bookings for Hanna (confirmed tickets)');
console.log('• 1 newsletter subscriber');
console.log('• 2 notifications for Hanna');
console.log('• Event images stored in backend/uploads/\n');

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('📝 NOTES');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('• All users are verified (no email confirmation needed)');
console.log('• Events have realistic dates (2027)');
console.log('• Ticket tiers, age restrictions, and tags included');
console.log('• QR codes generated for confirmed bookings');
console.log('• Images are placeholder posters (you can upload real ones)\n');

console.log('To seed this data into your Neon database:');
console.log('  NEON_URL="..." ./scripts/migrate-to-neon.sh\n');
