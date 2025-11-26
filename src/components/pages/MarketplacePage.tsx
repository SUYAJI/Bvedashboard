import { motion } from 'motion/react';
import { ShoppingBag, Tag, TrendingUp, Star } from 'lucide-react';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { ComponentControls } from '../ComponentControls';
import { useState } from 'react';

const listings = [
  { name: 'Community Garden Shares', price: '$25', category: 'Food', rating: 4.8, image: 'https://images.unsplash.com/photo-1595755973454-6f57c3ece624?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400&q=80' },
  { name: 'Local Handcraft Tools', price: '$45', category: 'Tools', rating: 4.9, image: 'https://images.unsplash.com/photo-1711006777187-2c991e1b90b2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400&q=80' },
  { name: 'Workshop Access Pass', price: '$15', category: 'Services', rating: 4.7, image: 'https://images.unsplash.com/photo-1510873660878-bdf8de0ed851?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400&q=80' },
  { name: 'Organic Produce Box', price: '$35', category: 'Food', rating: 4.9, image: 'https://images.unsplash.com/photo-1760259903445-1b9d9413b381?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400&q=80' },
  { name: 'Community Co-op Shares', price: '$100', category: 'Investment', rating: 5.0, image: 'https://images.unsplash.com/photo-1646579886135-068c73800308?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400&q=80' },
  { name: 'Skills Exchange Credits', price: '$20', category: 'Services', rating: 4.6, image: 'https://images.unsplash.com/photo-1759922378187-11a435837df8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400&q=80' },
];

export function MarketplacePage() {
  const [hiddenComponents, setHiddenComponents] = useState<Set<string>>(new Set());

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 md:p-8 max-w-[1600px] mx-auto"
    >
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center gap-2 mb-3">
          <ShoppingBag className="text-yellow-400" size={24} />
          <span className="text-xs uppercase tracking-wider text-gray-500">Community Exchange</span>
        </div>
        <h1 className="text-4xl md:text-5xl mb-4">Marketplace</h1>
        <p className="text-gray-400 text-lg">Buy, sell, and exchange within the community</p>
      </motion.div>

      {!hiddenComponents.has('listings') && (
        <div className="relative">
          <div className="absolute top-0 right-0 z-10">
            <ComponentControls 
              onHide={() => setHiddenComponents(prev => new Set(prev).add('listings'))}
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((listing, index) => (
              <motion.div
                key={listing.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.05 }}
                whileHover={{ scale: 1.03, y: -5 }}
                className="glass-card interactive-card hover:border-yellow-500/30 hover-lift"
              >
                <div className="relative h-48">
                  <ImageWithFallback 
                    src={listing.image}
                    alt={listing.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-4 right-4 stat-badge bg-black/50 backdrop-blur-xl">
                    {listing.category}
                  </div>
                </div>
                <div className="card-padding">
                  <h3 className="text-lg mb-2">{listing.name}</h3>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl text-yellow-400">{listing.price}</span>
                    <div className="flex items-center gap-1 text-sm">
                      <Star size={16} className="text-yellow-400 fill-yellow-400" />
                      <span>{listing.rating}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}