import { useEffect, useState, useMemo } from "react";
import { MapPin, Clock, ChevronRight, User, Mail } from "lucide-react";
import { useStore } from "../store/useStore";
import {
	isTradlyConfigured,
	TradlyApiError,
	createAddress,
	clearTradlyCart,
	addToTradlyCart,
} from "../lib/tradlyApi";
import { formatMoney } from "../lib/currency";
import { AddressForm, type AddressFormData } from "../components/AddressForm";
import { AddressSelector } from "../components/AddressSelector";

const DELIVERY_SLOTS = [
	{ id: "s1", label: "ASAP", sublabel: "30–45 mins", icon: "⚡" },
	{ id: "s2", label: "Morning", sublabel: "9:00 – 11:00 AM", icon: "🌅" },
	{
		id: "s3",
		label: "Afternoon",
		sublabel: "12:00 – 2:00 PM",
		icon: "☀️",
	},
	{ id: "s4", label: "Evening", sublabel: "5:00 – 7:00 PM", icon: "🌆" },
	{ id: "s5", label: "Night", sublabel: "8:00 – 10:00 PM", icon: "🌙" },
	{ id: "s6", label: "Schedule", sublabel: "Pick a date", icon: "📅" },
];

export function CheckoutPage() {
	const {
		cart,
		cartTotal,
		placeOrderAsync,
		setPage,
		tradlyUser,
		tradlyCart,
		verifySession,
		loginOrRegisterUser,
		verifyAndCompleteUser,
		setVerifySession,
		setTradlyUser,
		paymentMethods,
		paymentMethodsLoading,
		paymentMethodsError,
		fetchPaymentMethods,
		shippingMethods,
		shippingMethodsLoading,
		shippingMethodsError,
		fetchShippingMethods,
		addresses,
		addressesLoading,
		addressesError,
		selectedAddress,
		setSelectedAddress,
		fetchAddresses,
		createNewAddress,
		updateAddress,
		showAddressForm,
		setShowAddressForm,
		editingAddress,
		setEditingAddress,
	} = useStore();

	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [address, setAddress] = useState("");
	const [slot, setSlot] = useState("s1");
	const [paymentMethodId, setPaymentMethodId] = useState<number | null>(
		null,
	);
	const [shippingMethodId, setShippingMethodId] = useState<number | null>(
		null,
	);
	const [coordinates] = useState<{
		latitude: number;
		longitude: number;
	} | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [otpCode, setOtpCode] = useState("");
	const [otpError, setOtpError] = useState("");
	const [isRedirecting, setIsRedirecting] = useState(false);

	// Address handlers
	const handleAddressSubmit = async (data: AddressFormData) => {
		try {
			if (editingAddress) {
				await updateAddress(editingAddress.id, data);
			} else {
				await createNewAddress(data);
			}
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to save address");
		}
	};

	const handleAddAddress = () => {
		setEditingAddress(null);
		setShowAddressForm(true);
	};

	const handleEditAddress = (address: import("../lib/tradlyApi").TradlyAddress) => {
		setEditingAddress(address);
		setShowAddressForm(true);
	};

	const handleSelectAddress = (address: import("../lib/tradlyApi").TradlyAddress) => {
		setSelectedAddress(address);
	};

	// Use Tradly cart totals if available, otherwise fall back to local calculation
	const cartData = useMemo(() => {
		if (tradlyCart && tradlyCart.cart) {
			return {
				total: tradlyCart.cart.total.amount,
				grandTotal: tradlyCart.cart.grand_total.amount,
				shippingTotal:
					tradlyCart.cart.shipping_total.amount,
				pricingItems: tradlyCart.cart.pricing_items,
			};
		}
		// Fallback to local calculation
		const total = cartTotal();
		const deliveryFee = total >= 500 ? 0 : 30;
		return {
			total,
			grandTotal: total + deliveryFee,
			shippingTotal: deliveryFee,
			pricingItems: null,
		};
	}, [tradlyCart, cartTotal]);

	const selectedSlot = DELIVERY_SLOTS.find((s) => s.id === slot)!;
	const tradlyEnabled = isTradlyConfigured();

	useEffect(() => {
		if (tradlyEnabled) {
			fetchPaymentMethods();
			fetchShippingMethods();
		}
	}, [tradlyEnabled, fetchPaymentMethods, fetchShippingMethods]);

	useEffect(() => {
		if (paymentMethodId !== null) return;
		const defaultMethod =
			paymentMethods.find(
				(method) => method.default && method.active,
			) ?? paymentMethods.find((method) => method.active);
		if (defaultMethod) {
			setPaymentMethodId(defaultMethod.id);
		}
	}, [paymentMethods, paymentMethodId]);

	useEffect(() => {
		if (shippingMethodId !== null) return;
		const defaultMethod =
			shippingMethods.find(
				(method) => method.default && method.active,
			) ?? shippingMethods.find((method) => method.active);
		if (defaultMethod) {
			setShippingMethodId(defaultMethod.id);
		}
	}, [shippingMethods, shippingMethodId]);

	useEffect(() => {
		if (!tradlyUser) return;
		if (!name.trim() && tradlyUser.firstName) {
			setName(tradlyUser.firstName);
		}
		if (!email.trim() && tradlyUser.email) {
			setEmail(tradlyUser.email);
		}
	}, [tradlyUser, name, email]);

	// Fetch addresses when user is logged in
	useEffect(() => {
		if (tradlyUser && tradlyEnabled) {
			fetchAddresses();
		}
	}, [tradlyUser, tradlyEnabled, fetchAddresses]);

	// Update address from selected address
	useEffect(() => {
		if (selectedAddress) {
			const formatted = [
				selectedAddress.address_line_1,
				selectedAddress.address_line_2,
				selectedAddress.state,
				selectedAddress.post_code ? String(selectedAddress.post_code) : "",
				selectedAddress.country,
			]
				.filter(Boolean)
				.join(", ");
			setAddress(formatted || selectedAddress.formatted_address || "");
		}
	}, [selectedAddress]);

	if (cart.length === 0 && !isRedirecting) {
		return (
			<div className="page-enter flex flex-col items-center justify-center h-dvh pb-24 px-8 text-center">
				<span className="text-5xl mb-4">🛒</span>
				<h2 className="text-lg font-bold text-slate-800 mb-2">
					Nothing to checkout
				</h2>
				<p className="text-slate-500 text-sm mb-6">
					Add items to your cart first.
				</p>
				<button
					onClick={() => setPage("home")}
					className="bg-primary-500 text-white px-6 py-3 rounded-2xl font-semibold"
				>
					Browse Products
				</button>
			</div>
		);
	}

	// Show loading screen while redirecting to external payment
	if (isRedirecting) {
		return (
			<div className="page-enter flex flex-col items-center justify-center h-dvh pb-24 px-8 text-center">
				<div className="animate-spin text-5xl mb-4">💳</div>
				<h2 className="text-lg font-bold text-slate-800 mb-2">
					Redirecting to payment...
				</h2>
				<p className="text-slate-500 text-sm">
					Please wait while we redirect you to the secure payment page.
				</p>
			</div>
		);
	}

	const handleVerifyOtp = async () => {
		const code = parseInt(otpCode, 10);
		if (!otpCode || otpCode.length < 6 || Number.isNaN(code)) {
			setOtpError("Enter a valid 6-digit code");
			return;
		}

		const pending = verifySession?.pendingOrderData;
		if (!pending) {
			setOtpError(
				"Missing pending checkout data. Please try again.",
			);
			return;
		}

		setOtpError("");
		setLoading(true);
		try {
			// Step 1: Verify OTP and get auth key
			await verifyAndCompleteUser(code);

			// Get the updated user session with auth key
			const session = useStore.getState().tradlyUser;
			if (!session) {
				setOtpError(
					"Session not established. Please try again.",
				);
				return;
			}

			// Step 2: Clear existing Tradly cart (ignore errors)
			try {
				await clearTradlyCart(session.authKey);
			} catch {
				// Cart might not exist yet, which is fine
				console.log(
					"No existing cart to clear or cart clear failed",
				);
			}

			// Step 3: Add all items from local cart to Tradly cart
			for (const item of cart) {
				const listingId = parseInt(item.product.id, 10);

				// Parse variant ID: null for default variants, numeric ID otherwise
				let variantId: number | null = null;
				if (!item.variant.id.endsWith("-default")) {
					variantId = parseInt(item.variant.id, 10);
				}

				await addToTradlyCart(
					listingId,
					variantId,
					item.quantity,
					session.authKey,
				);
			}

			// Step 4: Create address and get ID
			const addressPayload = {
				name: pending.name,
				phone_number: "0000000000",
				address_line_1:
					pending.address.split(",")[0]?.trim() ||
					pending.address,
				address_line_2:
					pending.address
						.split(",")
						.slice(1)
						.join(",")
						.trim() || undefined,
				landmark:
					pending.address.split(",")[1]?.trim() ||
					undefined,
				state: "NA",
				post_code:
					pending.address.match(/\b\d{4,10}\b/)?.[0] ||
					"00000",
				country: "NA",
				type: "shipping_address" as const,
				coordinates: pending.coordinates ?? undefined,
			};

			const tradlyAddress = await createAddress(
				addressPayload,
				session.authKey,
			);

			// Step 5: Place order with the new address ID
			const updatedPending = {
				...pending,
				addressId: tradlyAddress.id,
			};

			const result = await placeOrderAsync(updatedPending);

			// Check if external payment redirect is required
			if (result.paymentRedirectUrl) {
				console.log(
					"Redirecting to external payment:",
					result.paymentRedirectUrl,
				);

				// Store order info for after payment return
				localStorage.setItem(
					"pending_order_id",
					result.orderId,
				);

				// Show redirecting screen before actual redirect
				setIsRedirecting(true);

				// Small delay to allow UI to update
				setTimeout(() => {
					if (result.paymentRedirectUrl) {
						window.location.href = result.paymentRedirectUrl;
					}
				}, 100);
				return;
			}

			setPage("checkout_success");
		} catch (err) {
			if (err instanceof TradlyApiError && err.status === 412) {
				setOtpError(
					"Invalid or expired OTP. Request a fresh OTP and try again.",
				);
			} else {
				setOtpError(
					err instanceof Error
						? err.message
						: "Verification failed. Try again.",
				);
			}
		} finally {
			setLoading(false);
		}
	};

	const handlePlaceOrder = async () => {
		if (!name.trim()) {
			setError("Please enter your name");
			return;
		}
		if (!email.trim() || !email.includes("@")) {
			setError("Please enter a valid email");
			return;
		}
		if (!address.trim()) {
			setError("Please enter a delivery address");
			return;
		}
		if (paymentMethodId === null) {
			setError("Please select a payment method");
			return;
		}
		if (shippingMethodId === null) {
			setError("Please select a shipping method");
			return;
		}

		setError("");
		setLoading(true);

		// Get the selected payment method to check its channel
		const selectedPaymentMethod = paymentMethods.find(
			(pm) => pm.id === paymentMethodId,
		);

		// Get coordinates from selected address if available
		const addressCoordinates = selectedAddress?.coordinates
			? {
				latitude: selectedAddress.coordinates.latitude,
				longitude: selectedAddress.coordinates.longitude,
			}
			: coordinates;

		const checkoutPayload = {
			address,
			slot: selectedSlot.label,
			name,
			email,
			paymentMethodId,
			paymentMethodChannel: selectedPaymentMethod?.channel,
			shippingMethodId,
			coordinates: addressCoordinates,
			addressId: selectedAddress?.id,
		};

		try {
			const emailLower = email.trim().toLowerCase();
			const sessionEmailLower = tradlyUser?.email
				?.trim()
				.toLowerCase();
			const needsFreshAuth =
				tradlyEnabled &&
				(!tradlyUser || sessionEmailLower !== emailLower);

			if (needsFreshAuth) {
				// Ensure we don't accidentally place an order with a stale persisted user session.
				if (
					tradlyUser &&
					sessionEmailLower !== emailLower
				) {
					setTradlyUser(null);
				}

				const firstName = name.split(" ")[0];
				const lastName =
					name.split(" ").slice(1).join(" ") || ".";

				// Call login/register without password - OTP based authentication
				const result = await loginOrRegisterUser(
					email,
					"", // Password not needed for OTP flow
					firstName,
					lastName,
				);

				if (result === "needs_verify") {
					setVerifySession({
						...useStore.getState().verifySession!,
						pendingOrderData: checkoutPayload,
					});
					setLoading(false);
					return;
				}
			}

			const result = await placeOrderAsync(checkoutPayload);

			// Check if external payment redirect is required
			if (result.paymentRedirectUrl) {
				console.log(
					"Redirecting to external payment:",
					result.paymentRedirectUrl,
				);

				// Store order info for after payment return
				localStorage.setItem(
					"pending_order_id",
					result.orderId,
				);

				// Show redirecting screen before actual redirect
				setIsRedirecting(true);

				// Small delay to allow UI to update
				setTimeout(() => {
					if (result.paymentRedirectUrl) {
						window.location.href = result.paymentRedirectUrl;
					}
				}, 100);
				return;
			}

			console.log(
				"Order placed successfully, navigating to checkout_success",
			);
			// Store success flag in localStorage as backup
			localStorage.setItem("checkout_success", "true");
			setPage("checkout_success");
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Could not place order.",
			);
		} finally {
			setLoading(false);
		}
	};

	if (verifySession) {
		return (
			<div className="page-enter h-dvh flex flex-col overflow-hidden">
				<div className="px-4 pt-6 pb-4 bg-white border-b border-slate-100 safe-top flex-shrink-0">
					<h1 className="text-xl font-black text-slate-900">
						Verify Email
					</h1>
				</div>
				<div className="flex-1 overflow-y-auto scrollbar-hide px-4 py-6 flex flex-col items-center">
					<div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-card border border-slate-100">
						<div className="text-center mb-6">
							<span className="text-5xl">
								📬
							</span>
							<h2 className="text-lg font-bold text-slate-800 mt-3">
								Check your inbox
							</h2>
							<p className="text-slate-500 text-sm mt-1">
								We sent a 6-digit code
								to
								<br />
								<span className="font-semibold text-slate-700">
									{
										verifySession.email
									}
								</span>
							</p>
						</div>

						<input
							type="number"
							placeholder="000000"
							value={otpCode}
							onChange={(e) => {
								setOtpCode(
									e.target.value.slice(
										0,
										6,
									),
								);
								setOtpError("");
							}}
							className={`w-full text-center text-2xl font-bold tracking-widest px-4 py-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 mb-3 ${
								otpError
									? "ring-2 ring-red-300"
									: "focus:ring-primary-300"
							}`}
							maxLength={6}
						/>

						{otpError && (
							<p className="text-red-500 text-xs text-center mb-3">
								{otpError}
							</p>
						)}

						<button
							onClick={handleVerifyOtp}
							disabled={loading}
							className={`w-full py-4 rounded-2xl font-bold text-base transition-all ${
								loading
									? "bg-primary-300 text-white"
									: "bg-primary-500 text-white shadow-lg shadow-primary-200 active:scale-[0.98]"
							}`}
						>
							{loading
								? "⏳ Verifying…"
								: "Verify & Place Order"}
						</button>

						<button
							onClick={() =>
								setVerifySession(null)
							}
							className="w-full text-center text-slate-400 text-sm mt-3 py-2"
						>
							Cancel
						</button>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="page-enter h-dvh flex flex-col overflow-hidden">
			<div className="px-4 pt-6 pb-4 bg-white border-b border-slate-100 safe-top flex-shrink-0">
				<h1 className="text-xl font-black text-slate-900">
					Checkout
				</h1>
			</div>

			<div className="flex-1 overflow-y-auto scrollbar-hide">
				<div className="px-4 py-4 space-y-5">
					<Section
						icon={
							<User
								size={18}
								className="text-primary-500"
							/>
						}
						title="Your Details"
					>
						<div className="space-y-3">
							<div className="relative">
								<User
									size={15}
									className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
								/>
								<input
									type="text"
									placeholder="Your name"
									value={name}
									onChange={(
										e,
									) => {
										setName(
											e
												.target
												.value,
										);
										setError(
											"",
										);
									}}
									className={`w-full pl-9 pr-4 py-3 bg-slate-50 rounded-2xl text-sm text-slate-800 outline-none focus:ring-2 ${
										error &&
										!name.trim()
											? "ring-2 ring-red-300"
											: "focus:ring-primary-300"
									}`}
								/>
							</div>
							<div className="relative">
								<Mail
									size={15}
									className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
								/>
								<input
									type="email"
									placeholder="your@email.com"
									value={email}
									onChange={(
										e,
									) => {
										setEmail(
											e
												.target
												.value,
										);
										setError(
											"",
										);
									}}
									className={`w-full pl-9 pr-4 py-3 bg-slate-50 rounded-2xl text-sm text-slate-800 outline-none focus:ring-2 ${
										error &&
										(!email.trim() ||
											!email.includes(
												"@",
											))
											? "ring-2 ring-red-300"
											: "focus:ring-primary-300"
									}`}
								/>
							</div>
						</div>
					</Section>

					<Section
						icon={
							<MapPin
								size={18}
								className="text-primary-500"
							/>
						}
						title="Delivery Address"
					>
						{tradlyUser ? (
							<AddressSelector
								addresses={addresses}
								selectedAddress={selectedAddress}
								onSelectAddress={handleSelectAddress}
								onAddAddress={handleAddAddress}
								onEditAddress={handleEditAddress}
								isLoading={addressesLoading}
							/>
						) : (
							<div className="space-y-3">
								<textarea
									rows={3}
									placeholder="Enter your full delivery address…"
									value={address}
									onChange={(e) => {
										setAddress(e.target.value);
										setError("");
									}}
									className={`w-full px-4 py-3 bg-slate-50 rounded-2xl text-sm text-slate-800 outline-none resize-none focus:ring-2 ${
										error && !address.trim()
											? "ring-2 ring-red-300"
											: "focus:ring-primary-300"
									}`}
								/>
								{addressesError && (
									<p className="text-red-500 text-xs">{addressesError}</p>
								)}
							</div>
						)}
					</Section>

					<Section
						icon={
							<Clock
								size={18}
								className="text-primary-500"
							/>
						}
						title="Delivery Time"
					>
						<div className="grid grid-cols-3 gap-2">
							{DELIVERY_SLOTS.map((s) => (
								<button
									key={s.id}
									onClick={() =>
										setSlot(
											s.id,
										)
									}
									className={`flex flex-col items-center gap-1 py-3 px-2 rounded-2xl border-2 transition-all ${
										slot ===
										s.id
											? "border-primary-500 bg-primary-50"
											: "border-slate-200 bg-white"
									}`}
								>
									<span className="text-xl">
										{s.icon}
									</span>
									<span
										className={`text-xs font-bold leading-tight text-center ${
											slot ===
											s.id
												? "text-primary-700"
												: "text-slate-700"
										}`}
									>
										{s.label}
									</span>
									<span className="text-[10px] text-slate-400 text-center leading-tight">
										{
											s.sublabel
										}
									</span>
								</button>
							))}
						</div>
					</Section>

					<Section
						icon={
							<span className="text-lg">
								🚚
							</span>
						}
						title="Shipping Method"
					>
						{shippingMethodsLoading && (
							<p className="text-sm text-slate-500">
								Loading shipping methods…
							</p>
						)}

						{!shippingMethodsLoading &&
							shippingMethods.length ===
								0 && (
								<p className="text-sm text-red-500">
									{shippingMethodsError ||
										"No active shipping method found for this tenant."}
								</p>
							)}

						<div className="space-y-2">
							{shippingMethods.map((sm) => (
								<button
									key={sm.id}
									onClick={() => {
										setShippingMethodId(
											sm.id,
										);
										setError(
											"",
										);
									}}
									className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border-2 transition-all ${
										shippingMethodId ===
										sm.id
											? "border-primary-500 bg-primary-50"
											: "border-slate-200 bg-white"
									}`}
								>
									<div
										className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
											shippingMethodId ===
											sm.id
												? "border-primary-500 bg-primary-500"
												: "border-slate-300"
										}`}
									>
										{shippingMethodId ===
											sm.id && (
											<div className="w-2 h-2 rounded-full bg-white" />
										)}
									</div>
									<span className="text-lg">
										🚚
									</span>
									<span
										className={`font-medium text-sm ${
											shippingMethodId ===
											sm.id
												? "text-primary-700"
												: "text-slate-700"
										}`}
									>
										{sm.name}
									</span>
									{shippingMethodId ===
										sm.id && (
										<ChevronRight
											size={
												16
											}
											className="ml-auto text-primary-400"
										/>
									)}
								</button>
							))}
						</div>
					</Section>

					<Section
						icon={
							<span className="text-lg">
								🧾
							</span>
						}
						title="Order Summary"
					>
						<div className="space-y-2">
							{cart.map((item) => (
								<div
									key={`${item.product.id}-${item.variant.id}`}
									className="flex items-center justify-between text-sm"
								>
									<span className="text-slate-600 flex-1 truncate">
										{
											item
												.product
												.emoji
										}{" "}
										{
											item
												.product
												.name
										}{" "}
										·{" "}
										{
											item
												.variant
												.label
										}
									</span>
									<span className="text-slate-800 font-medium ml-2 flex-shrink-0">
										{formatMoney(
											item
												.variant
												.price,
										)}{" "}
										×{" "}
										{
											item.quantity
										}
									</span>
								</div>
							))}
							<div className="border-t border-slate-100 pt-2 mt-2 space-y-1">
								{/* Show pricing items from Tradly API if available */}
								{cartData.pricingItems &&
									cartData.pricingItems.map(
										(
											item,
										) => (
											<div
												key={
													item.short_code
												}
												className="flex justify-between text-sm text-slate-500"
											>
												<span>
													{
														item.name
													}
												</span>
												<span>
													{
														item
															.buying
															.formatted
													}
												</span>
											</div>
										),
									)}

								{/* If no pricing items, show basic breakdown */}
								{!cartData.pricingItems && (
									<>
										<div className="flex justify-between text-sm text-slate-500">
											<span>
												Subtotal
											</span>
											<span>
												{formatMoney(
													cartData.total,
												)}
											</span>
										</div>
										<div className="flex justify-between text-sm text-slate-500">
											<span>
												Delivery
											</span>
											<span
												className={
													cartData.shippingTotal ===
													0
														? "text-green-600"
														: ""
												}
											>
												{cartData.shippingTotal ===
												0
													? "Free"
													: formatMoney(
															cartData.shippingTotal,
														)}
											</span>
										</div>
									</>
								)}

								<div className="flex justify-between font-bold text-slate-900">
									<span>
										Total
									</span>
									<span>
										{formatMoney(
											cartData.grandTotal,
										)}
									</span>
								</div>
							</div>
						</div>
					</Section>

					<Section
						icon={
							<span className="text-lg">
								💳
							</span>
						}
						title="Payment Method"
					>
						{paymentMethodsLoading && (
							<p className="text-sm text-slate-500">
								Loading payment methods…
							</p>
						)}

						{!paymentMethodsLoading &&
							paymentMethods.length ===
								0 && (
								<p className="text-sm text-red-500">
									{paymentMethodsError ||
										"No active payment method found for this tenant."}
								</p>
							)}

						<div className="space-y-2">
							{paymentMethods.map((pm) => (
								<button
									key={pm.id}
									onClick={() => {
										setPaymentMethodId(
											pm.id,
										);
										setError(
											"",
										);
									}}
									className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border-2 transition-all ${
										paymentMethodId ===
										pm.id
											? "border-primary-500 bg-primary-50"
											: "border-slate-200 bg-white"
									}`}
								>
									<div
										className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
											paymentMethodId ===
											pm.id
												? "border-primary-500 bg-primary-500"
												: "border-slate-300"
										}`}
									>
										{paymentMethodId ===
											pm.id && (
											<div className="w-2 h-2 rounded-full bg-white" />
										)}
									</div>
									<span className="text-lg">
										💳
									</span>
									<span
										className={`font-medium text-sm ${
											paymentMethodId ===
											pm.id
												? "text-primary-700"
												: "text-slate-700"
										}`}
									>
										{pm.name}
									</span>
									{paymentMethodId ===
										pm.id && (
										<ChevronRight
											size={
												16
											}
											className="ml-auto text-primary-400"
										/>
									)}
								</button>
							))}
						</div>
					</Section>

					{error && (
						<p className="text-red-500 text-sm">
							{error}
						</p>
					)}
				</div>
			</div>

			<div
				className="px-4 py-4 bg-white border-t border-slate-100 flex-shrink-0"
				style={{
					paddingBottom:
						"calc(5.5rem + env(safe-area-inset-bottom))",
				}}
			>
				<button
					onClick={handlePlaceOrder}
					disabled={
						loading || paymentMethods.length === 0
					}
					className={`w-full py-4 rounded-2xl font-bold text-base transition-all ${
						loading
							? "bg-primary-300 text-white"
							: "bg-primary-500 text-white shadow-lg shadow-primary-200 active:scale-[0.98]"
					}`}
				>
					{loading
						? "⏳ Placing your order…"
						: `Place Order · ${formatMoney(cartData.grandTotal)}`}
				</button>
			</div>

			{/* Address Form Modal */}
			{showAddressForm && (
				<AddressForm
					onSubmit={handleAddressSubmit}
					onCancel={() => {
						setShowAddressForm(false);
						setEditingAddress(null);
					}}
					initialData={editingAddress || undefined}
					isLoading={addressesLoading}
				/>
			)}
		</div>
	);
}

function Section({
	icon,
	title,
	children,
}: {
	icon: React.ReactNode;
	title: string;
	children: React.ReactNode;
}) {
	return (
		<div className="bg-white rounded-2xl p-4 shadow-card border border-slate-100">
			<div className="flex items-center gap-2 mb-3">
				{icon}
				<h3 className="font-bold text-slate-800 text-sm">
					{title}
				</h3>
			</div>
			{children}
		</div>
	);
}

