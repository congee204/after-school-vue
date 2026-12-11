const app = Vue.createApp({
    data() {
        return {
          sitename: 'After School Classes',
          serverUrl: 'https://m00986297-after-school.onrender.com',   
          sortBy: 'topic',                                             
          sortOrder: 'asc',
          showCart: false,
          cart: [],
          name: '',
          phone:'',
          orderSubmitted: false,
          loading: true,                                               
          error: '',                                                   
          lessons: []                                                  
        };
    },
    created() {                                                        
        this.fetchLessons();
    },
    computed: {
        sortedLessons() {
            const sorted = [...this.lessons];
            sorted.sort((a, b) => {
                let result;
                if (typeof a[this.sortBy] === 'string') {
                    result = a[this.sortBy].localeCompare(b[this.sortBy]);
                } else {
                    result = a[this.sortBy] - b[this.sortBy];
                }
                return this.sortOrder === 'asc' ? result : -result;
            });
            return sorted;
        },
        cartItems() {
            const grouped = [];
            this.cart.forEach(id => {
                const existing = grouped.find(item => item.lesson._id === id);   
                if (existing) {
                    existing.quantity++;
                } else {
                    grouped.push({
                        lesson: this.lessons.find(lesson => lesson._id === id),  
                        quantity: 1
                    });
                }
            });
            return grouped;
        },
        cartTotal() {
            return this.cartItems.reduce((total, item) => total + item.lesson.price * item.quantity, 0);
        },
        isNameValid() {
            return /^[A-Za-z\s]+$/.test(this.name);
        },
        isPhoneValid() {
            return /^0\d{9}$/.test(this.phone);   
        }
    },
    methods: {
        fetchLessons() {                                                
            fetch(this.serverUrl + '/lessons')
                .then(response => {
                    if (!response.ok) {
                        throw new Error('Server error');
                    }
                    return response.json();
                })
                .then(data => {
                    this.lessons = data;
                    this.loading = false;
                })
                .catch(() => {
                    this.error = 'Could not load lessons. Please try again.';
                    this.loading = false;
                });
        },
        addToCart(lesson) {
            if (lesson.space > 0) {                                     
                lesson.space--;
                this.cart.push(lesson._id);                             
            }
        },
        removeFromCart(lessonId) {
            const index = this.cart.indexOf(lessonId);
            if (index !== -1) {
                this.cart.splice(index, 1);
                this.lessons.find(l => l._id === lessonId).space++;     
            }
            if (this.cart.length === 0) {
                this.showCart = false;
            }
        },
        checkout() {
            if (this.isNameValid && this.isPhoneValid) {
                this.orderSubmitted = true;
                this.cart = [];
                this.name = '';
                this.phone = '';
            }
        },
        backToLessons() {
            this.orderSubmitted = false;
            this.showCart = false;
        }
    }
});
app.mount('#app');