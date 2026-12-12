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
          phone: '',
          orderSubmitted: false,
          loading: true,
          error: '',
          submitting: false,   
          orderError: '',      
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
        // replaces the old checkout(): POST the order, then PUT the new spaces
        checkout() {
            if (!(this.isNameValid && this.isPhoneValid) || this.submitting) {
                return;
            }
            this.submitting = true;
            this.orderError = '';

            // what is being bought: lesson id and number of spaces
            const items = this.cartItems.map(item => ({
                lessonID: item.lesson._id,
                spaces: item.quantity
            }));
            // the remaining spaces for each lesson, to send to the PUT route
            const updates = this.cartItems.map(item => ({
                id: item.lesson._id,
                space: item.lesson.space
            }));

            // 1) POST: save the order
            fetch(this.serverUrl + '/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: this.name, phone: this.phone, items: items })
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error('Order failed');
                }
                return response.json();
            })
            // 2) PUT: update the spaces of each lesson in the order
            .then(() => {
                return Promise.all(updates.map(update =>
                    fetch(this.serverUrl + '/lessons/' + update.id, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ space: update.space })
                    }).then(response => {
                        if (!response.ok) {
                            throw new Error('Update failed');
                        }
                    })
                ));
            })
            // 3) show the confirmation and reset the cart
            .then(() => {
                this.orderSubmitted = true;
                this.cart = [];
                this.name = '';
                this.phone = '';
            })
            .catch(() => {
                this.orderError = 'Could not submit your order. Please try again.';
            })
            .finally(() => {
                this.submitting = false;
            });
        },
        backToLessons() {
            this.orderSubmitted = false;
            this.showCart = false;
        }
    }
});
app.mount('#app');