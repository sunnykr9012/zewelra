import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/* =========================================================
   CART STORE
   Persisted to localStorage
========================================================= */

export const useCartStore = create(
  persist(
    (set, get) => ({
      /* =========================
         STATE
      ========================= */

      items: [],

      /* =========================
         ADD ITEM
      ========================= */

      addItem: (product, qty = 1) => {
        if (!product) return;

        const productId =
          product.productId ||
          product._id ||
          product.id ||
          product.slug;

        if (!productId) {
          console.error(
            'Unable to add product: product ID missing',
            product
          );

          return;
        }

        const quantity = Math.max(
          1,
          Number(qty) || 1
        );

        const currentItems = get().items;

        /*
         * Purity / size ko cart identity me include kar rahe hain.
         *
         * Example:
         * Same product colour A size 8
         * and same product colour B size 10
         * separate cart rows banenge.
         */

        const selectedPurity =
          product.selectedPurity ||
          product.purity ||
          '';

        const selectedSize =
          product.selectedSize ||
          '';

        const variantKey = [
          String(productId),
          selectedPurity,
          selectedSize,
        ].join('-');

        const existingItem =
          currentItems.find(
            (item) =>
              item.variantKey === variantKey
          );

        /* =========================
           EXISTING ITEM
        ========================= */

        if (existingItem) {
          set({
            items: currentItems.map(
              (item) =>
                item.variantKey === variantKey
                  ? {
                      ...item,

                      qty:
                        Number(item.qty || 1) +
                        quantity,
                    }
                  : item
            ),
          });

          return;
        }

        /* =========================
           IMAGE
        ========================= */

        const image =
          product.image ||
          product.images?.[0]?.thumb ||
          product.images?.[0]?.full ||
          '';

        const placeholder =
          product.placeholder ||
          product.images?.[0]?.placeholder ||
          '';

        /* =========================
           NEW CART ITEM
        ========================= */

        const cartItem = {
          productId,

          variantKey,

          name:
            product.name ||
            'Zewelra Jewellery',

          slug:
            product.slug ||
            '',

          category:
            product.category ||
            '',

          price:
            Number(product.price) || 0,

          originalPrice:
            Number(product.originalPrice) || 0,

          discount:
            Number(product.discount) || 0,

          image,

          placeholder,

          selectedPurity,

          selectedSize,

          metal:
            product.metal ||
            '',

          weight:
            product.weight ||
            '',

          badge:
            product.badge ||
            '',

          inStock:
            product.inStock !== false,

          qty:
            quantity,
        };

        set({
          items: [
            ...currentItems,
            cartItem,
          ],
        });
      },

      /* =========================
         UPDATE QUANTITY
      ========================= */

      updateQty: (
        id,
        qty
      ) => {
        const quantity =
          Number(qty);

        if (
          !Number.isFinite(quantity)
        ) {
          return;
        }

        /*
         * CartPage variantKey bheje to usko use karo.
         * Old cart ke liye productId support bhi rakha hai.
         */

        if (quantity < 1) {
          get().removeItem(id);

          return;
        }

        set({
          items:
            get().items.map(
              (item) => {
                const matches =
                  item.variantKey === id ||
                  item.productId === id;

                return matches
                  ? {
                      ...item,

                      qty:
                        quantity,
                    }
                  : item;
              }
            ),
        });
      },

      /* =========================
         REMOVE ITEM
      ========================= */

      removeItem: (id) => {
        set({
          items:
            get().items.filter(
              (item) =>
                item.variantKey !== id &&
                item.productId !== id
            ),
        });
      },

      /* =========================
         CLEAR CART
      ========================= */

      clearCart: () => {
        set({
          items: [],
        });
      },

      /* =========================
         CART COUNT
      ========================= */

      getCartCount: () => {
        return get().items.reduce(
          (
            total,
            item
          ) =>
            total +
            Math.max(
              1,
              Number(item.qty) || 1
            ),
          0
        );
      },

      /* =========================
         SUBTOTAL
      ========================= */

      getSubtotal: () => {
        return get().items.reduce(
          (
            total,
            item
          ) => {
            const price =
              Number(
                item.price
              ) || 0;

            const qty =
              Math.max(
                1,
                Number(
                  item.qty
                ) || 1
              );

            return (
              total +
              price * qty
            );
          },
          0
        );
      },

      /* =========================
         SHIPPING
      ========================= */

      getShippingPrice: () => {
        const subtotal =
          get().getSubtotal();

        /*
         * ₹50,000 OR MORE
         * = Free shipping
         */

        return subtotal >= 50000
          ? 0
          : subtotal > 0
            ? 299
            : 0;
      },

      /* =========================
         TOTAL
      ========================= */

      getTotal: () => {
        const subtotal =
          get().getSubtotal();

        const shipping =
          get().getShippingPrice();

        return (
          subtotal +
          shipping
        );
      },
    }),

    {
      name:
        'zewelra-cart',

      version: 2,

      /*
       * Sirf actual cart data persist hoga.
       * Functions localStorage me save nahi hote.
       */

      partialize: (state) => ({
        items:
          state.items,
      }),
    }
  )
);

/* =========================================================
   AUTH STORE
========================================================= */

export const useAuthStore = create(
  persist(
    (set) => ({
      /* =========================
         STATE
      ========================= */

      user: null,

      token: null,

      isAuthenticated: false,

      /* =========================
         LOGIN / SET AUTH
      ========================= */

      setAuth: (
        user,
        token
      ) => {
        if (token) {
          localStorage.setItem(
            'token',
            token
          );
        }

        set({
          user,

          token,

          isAuthenticated:
            Boolean(
              user &&
              token
            ),
        });
      },

      /* =========================
         LOGOUT
      ========================= */

      logout: () => {
        localStorage.removeItem(
          'token'
        );

        set({
          user: null,

          token: null,

          isAuthenticated: false,
        });
      },

      /* =========================
         UPDATE USER
      ========================= */

      updateUser: (
        user
      ) => {
        set({
          user,
        });
      },
    }),

    {
      name:
        'zewelra-auth',

      version: 1,

      partialize: (
        state
      ) => ({
        user:
          state.user,

        token:
          state.token,

        isAuthenticated:
          state.isAuthenticated,
      }),
    }
  )
);

/* =========================================================
   UI STORE
   Not persisted
========================================================= */

export const useUIStore = create(
  (set) => ({
    isMobileMenuOpen:
      false,

    isSearchOpen:
      false,

    isCartOpen:
      false,

    toggleMobileMenu:
      () =>
        set(
          (
            state
          ) => ({
            isMobileMenuOpen:
              !state.isMobileMenuOpen,
          })
        ),

    toggleSearch:
      () =>
        set(
          (
            state
          ) => ({
            isSearchOpen:
              !state.isSearchOpen,
          })
        ),

    toggleCart:
      () =>
        set(
          (
            state
          ) => ({
            isCartOpen:
              !state.isCartOpen,
          })
        ),

    closeAll:
      () =>
        set({
          isMobileMenuOpen:
            false,

          isSearchOpen:
            false,

          isCartOpen:
            false,
        }),
  })
);