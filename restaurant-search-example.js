

const restaurantSearchExample = `
<script>

document.querySelector('.reservation-form')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const searchInput = this.querySelector('input[placeholder="Miasto lub restauracja"]');
    const location = searchInput?.value || 'Warszawa';
    
    if (!location.trim()) {
        alert('Proszę podaj miasto');
        return;
    }
    
    try {
   
        const response = await fetch(\`/api/restaurants?location=\${encodeURIComponent(location)}\`);
        const data = await response.json();
        
        if (data.success && data.restaurants && data.restaurants.length > 0) {
           
            const container = document.querySelector('.restaurant-cards');
            container.innerHTML = ''; // Wyczyść poprzednie
            
            data.restaurants.forEach((restaurant) => {
                const card = document.createElement('div');
                card.className = 'restaurant-card';
                card.innerHTML = \`
                    <img src="\${restaurant.image || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=400&q=80'}" alt="\${restaurant.name}">
                    <div class="card-content">
                        <h4>\${restaurant.name}</h4>
                        <p>\${restaurant.city}</p>
                        <span class="rest-type">\${restaurant.type}</span>
                        <span class="rest-rating">\${restaurant.rating} ★</span>
                        <span class="rest-price">\${restaurant.price_level}</span>
                        <button class="details-btn" onclick="alert('Szczegóły: \${restaurant.name}')">Zob. szczegóły</button>
                    </div>
                \`;
                container.appendChild(card);
            });
            
       
            document.querySelector('.restaurants').scrollIntoView({ behavior: 'smooth' });
        } else {
            alert('Nie znaleziono restauracji dla miasta: ' + location);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Błąd podczas wyszukiwania restauracji');
    }
});
</script>
`;

console.log('To enable dynamic restaurant search, add the code above to index.html');
