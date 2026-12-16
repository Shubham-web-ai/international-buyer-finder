/**
 * Public demo statistics.
 *
 * This controller never touches the private `buyers` collection. The sample
 * figures below are safe for visitors because they are not user-owned data.
 */
const demoBuyers = [
  { companyName: 'Nordic Textiles AB', contactPerson: 'Erik Lind', country: 'Sweden', productInterest: 'Organic cotton', status: 'Qualified' },
  { companyName: 'Al Faisal Trading', contactPerson: 'Omar Faisal', country: 'United Arab Emirates', productInterest: 'Packaging materials', status: 'Negotiation' },
  { companyName: 'Bavaria Foods GmbH', contactPerson: 'Anna Mueller', country: 'Germany', productInterest: 'Spices', status: 'New' },
  { companyName: 'Pacific Rim Exports', contactPerson: 'James Wong', country: 'Singapore', productInterest: 'Seafood', status: 'Contacted' },
  { companyName: 'Lyon Luxe SARL', contactPerson: 'Camille Dubois', country: 'France', productInterest: 'Textiles', status: 'Closed' },
  { companyName: 'Mumbai Spice House', contactPerson: 'Priya Sharma', country: 'India', productInterest: 'Spices', status: 'New' },
  { companyName: 'Cape Agro Partners', contactPerson: 'Liam Botha', country: 'South Africa', productInterest: 'Fresh produce', status: 'Qualified' },
  { companyName: 'Andes Importadora', contactPerson: 'Sofia Rojas', country: 'Chile', productInterest: 'Packaging materials', status: 'Contacted' },
  { companyName: 'Rotterdam Bulk BV', contactPerson: 'Jan de Vries', country: 'Netherlands', productInterest: 'Organic cotton', status: 'New' },
  { companyName: 'Osaka Components Ltd', contactPerson: 'Yuki Tanaka', country: 'Japan', productInterest: 'Industrial parts', status: 'Negotiation' },
  { companyName: 'Toronto Green Foods', contactPerson: 'Emma Wilson', country: 'Canada', productInterest: 'Fresh produce', status: 'Qualified' },
  { companyName: 'Sydney Coastal Trade', contactPerson: 'Noah Harris', country: 'Australia', productInterest: 'Seafood', status: 'Closed' },
];

function countByStatus(status) {
  return demoBuyers.filter((buyer) => buyer.status === status).length;
}

export const getDemoStats = (req, res) => {
  res.json({
    demo: true,
    total: demoBuyers.length,
    countriesCovered: new Set(demoBuyers.map((buyer) => buyer.country.trim())).size,
    byStatus: ['New', 'Contacted', 'Qualified', 'Negotiation', 'Closed'].map((_id) => ({
      _id,
      count: countByStatus(_id),
    })),
    byCountry: Object.entries(
      demoBuyers.reduce((acc, buyer) => {
        acc[buyer.country] = (acc[buyer.country] || 0) + 1;
        return acc;
      }, {})
    )
      .map(([_id, count]) => ({ _id, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    recentBuyers: demoBuyers.slice(0, 5),
  });
};
