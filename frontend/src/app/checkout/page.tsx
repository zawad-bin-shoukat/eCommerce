'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import Link from 'next/link';
import { HiOutlineLockClosed, HiOutlineShieldCheck } from 'react-icons/hi';
import { loadStripe } from '@stripe/stripe-js';
import {
    Elements,
    CardElement,
    useStripe,
    useElements,
} from '@stripe/react-stripe-js';

const stripePromise = loadStripe(
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''
);

const addressSchema = z.object({
    firstName: z.string().min(1, 'Required'),
    lastName: z.string().min(1, 'Required'),
    street: z.string().min(1, 'Required'),
    city: z.string().min(1, 'Required'),
    state: z.string().min(1, 'Required'),
    zip: z.string().min(1, 'Required'),
    country: z.string().min(1, 'Required'),
});

// ─── Inner checkout form that has access to Stripe hooks ───
function CheckoutForm() {
    const router = useRouter();
    const stripe = useStripe();
    const elements = useElements();
    const { isAuthenticated } = useAuthStore();

    const [loading, setLoading] = useState(false);
    const [cardReady, setCardReady] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [cart, setCart] = useState<any>(null);
    const [form, setForm] = useState({
        firstName: '', lastName: '', street: '', city: '', state: '', zip: '', country: 'US',
    });

    // Fetch cart on mount to show order summary
    useEffect(() => {
        if (isAuthenticated) {
            api.get<any>('/api/cart').then(setCart).catch(() => null);
        }
    }, [isAuthenticated]);

    const items = cart?.items || [];
    const subtotal = items.reduce(
        (sum: number, item: any) => sum + Number(item.price) * item.quantity,
        0
    );
    const tax = subtotal * 0.08;
    const total = subtotal + tax;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!stripe || !elements) return;

        setErrors({});
        const result = addressSchema.safeParse(form);
        if (!result.success) {
            const fieldErrors: Record<string, string> = {};
            result.error.issues.forEach((i) => { fieldErrors[i.path[0] as string] = i.message; });
            setErrors(fieldErrors);
            return;
        }

        setLoading(true);
        try {
            // 1. Create order in backend
            const shippingAddress = JSON.stringify(form);
            const order = await api.post<any>('/api/orders', { shippingAddress, notes: '' });

            // 2. Create Stripe PaymentIntent via our payment service
            const paymentData = await api.post<any>('/api/payments/intent', {
                orderId: order.id,
                amount: total,
                currency: 'usd',
                idempotencyKey: `order-${order.id}`,
            });

            const { clientSecret } = paymentData;
            if (!clientSecret) {
                throw new Error('Failed to create payment session');
            }

            // 3. Confirm card payment with Stripe.js
            const cardElement = elements.getElement(CardElement);
            if (!cardElement) throw new Error('Card element not found');

            const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(
                clientSecret,
                {
                    payment_method: {
                        card: cardElement,
                        billing_details: {
                            name: `${form.firstName} ${form.lastName}`,
                            address: {
                                line1: form.street,
                                city: form.city,
                                state: form.state,
                                postal_code: form.zip,
                                country: form.country,
                            },
                        },
                    },
                }
            );

            if (stripeError) {
                throw new Error(stripeError.message);
            }

            // 4. Tell our backend the payment was confirmed
            if (paymentIntent?.id) {
                await api.post('/api/payments/confirm', { paymentIntentId: paymentIntent.id });
            }

            toast.success('🎉 Order placed & payment successful!');
            router.push('/orders');
        } catch (err: any) {
            toast.error(err.message || 'Payment failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const inputField = (name: string, label: string, placeholder: string, colSpan?: string) => (
        <div className={colSpan || ''}>
            <label className="block text-sm font-medium text-surface-300 mb-1.5">{label}</label>
            <input
                className={`input ${errors[name] ? 'border-red-500' : ''}`}
                placeholder={placeholder}
                value={(form as any)[name]}
                onChange={(e) => setForm({ ...form, [name]: e.target.value })}
            />
            {errors[name] && <p className="text-red-400 text-xs mt-1">{errors[name]}</p>}
        </div>
    );

    return (
        <form onSubmit={handleSubmit}>
            <div className="grid lg:grid-cols-5 gap-8">
                {/* Left: Address + Payment */}
                <div className="lg:col-span-3 space-y-6">
                    {/* Shipping Address */}
                    <div className="card-glass p-6">
                        <h2 className="text-lg font-semibold text-white mb-4">Shipping Address</h2>
                        <div className="grid grid-cols-2 gap-4">
                            {inputField('firstName', 'First Name', 'John')}
                            {inputField('lastName', 'Last Name', 'Doe')}
                            {inputField('street', 'Street Address', '123 Main St', 'col-span-2')}
                            {inputField('city', 'City', 'New York')}
                            {inputField('state', 'State', 'NY')}
                            {inputField('zip', 'ZIP Code', '10001')}
                            {inputField('country', 'Country', 'US')}
                        </div>
                    </div>

                    {/* Stripe Card Element */}
                    <div className="card-glass p-6">
                        <div className="flex items-center gap-2 mb-4">
                            <HiOutlineLockClosed className="w-5 h-5 text-emerald-400" />
                            <h2 className="text-lg font-semibold text-white">Payment Details</h2>
                        </div>
                        <div className="p-4 bg-surface-800/70 rounded-xl border border-surface-700">
                            <CardElement
                                onChange={(e) => setCardReady(e.complete)}
                                options={{
                                    style: {
                                        base: {
                                            fontSize: '16px',
                                            color: '#e2e8f0',
                                            '::placeholder': { color: '#64748b' },
                                            iconColor: '#818cf8',
                                        },
                                        invalid: { color: '#f87171' },
                                    },
                                }}
                            />
                        </div>
                        <p className="text-xs text-surface-500 mt-3 flex items-center gap-1">
                            <HiOutlineShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                            Secured by Stripe. We never store your card details.
                        </p>
                        <p className="text-xs text-surface-600 mt-1">
                            Test: <span className="text-surface-400 font-mono">4242 4242 4242 4242</span> · Any future date · Any CVC
                        </p>
                    </div>
                </div>

                {/* Right: Order Summary */}
                <div className="lg:col-span-2">
                    <div className="card-glass p-6 sticky top-24 space-y-4">
                        <h3 className="font-semibold text-white text-lg">Order Summary</h3>

                        {/* Cart Items */}
                        {items.length > 0 && (
                            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                {items.map((item: any) => (
                                    <div key={item.id} className="flex justify-between text-sm">
                                        <span className="text-surface-400 truncate max-w-[60%]">
                                            {item.name || `Product #${item.productId?.slice(0, 6)}`}
                                            <span className="text-surface-600"> ×{item.quantity}</span>
                                        </span>
                                        <span className="text-surface-200 font-medium">
                                            ${(Number(item.price) * item.quantity).toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="border-t border-surface-700 pt-4 space-y-2 text-sm">
                            <div className="flex justify-between text-surface-400">
                                <span>Subtotal</span>
                                <span className="text-white">${subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-surface-400">
                                <span>Shipping</span>
                                <span className="text-emerald-400">Free</span>
                            </div>
                            <div className="flex justify-between text-surface-400">
                                <span>Tax (8%)</span>
                                <span className="text-white">${tax.toFixed(2)}</span>
                            </div>
                            <div className="border-t border-surface-700 pt-2 flex justify-between">
                                <span className="font-semibold text-white">Total</span>
                                <span className="text-xl font-bold gradient-text">${total.toFixed(2)}</span>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading || !stripe || !cardReady}
                            className="btn-primary w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                    </svg>
                                    Processing…
                                </span>
                            ) : (
                                `Pay $${total.toFixed(2)}`
                            )}
                        </button>
                        <p className="text-center text-xs text-surface-600">
                            By placing your order, you agree to our terms & conditions.
                        </p>
                    </div>
                </div>
            </div>
        </form>
    );
}

// ─── Page wrapper provides Stripe context ───
export default function CheckoutPage() {
    const { isAuthenticated } = useAuthStore();

    if (!isAuthenticated) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-20 text-center animate-fade-in">
                <HiOutlineLockClosed className="w-16 h-16 text-surface-600 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Sign in to checkout</h1>
                <p className="text-surface-500 mb-6">Please sign in to complete your purchase.</p>
                <Link href="/auth/login" className="btn-primary">Sign In</Link>
            </div>
        );
    }

    const stripeOptions = {
        appearance: {
            theme: 'night' as const,
            variables: {
                colorPrimary: '#818cf8',
                colorBackground: '#1e293b',
                colorText: '#e2e8f0',
                borderRadius: '8px',
            },
        },
    };

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            <h1 className="text-3xl font-bold text-white mb-8">Checkout</h1>
            <Elements stripe={stripePromise} options={stripeOptions}>
                <CheckoutForm />
            </Elements>
        </div>
    );
}
