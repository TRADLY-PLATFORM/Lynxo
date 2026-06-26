import { useEffect } from "react";
import { useStore } from "./store/useStore";
import { Navigation } from "./components/Navigation";
import { VariantSheet } from "./components/ProductCard";
import { CartErrorModal } from "./components/CartErrorModal";
import { HomePage } from "./pages/Home";
import { CartPage } from "./pages/Cart";
// import { CheckoutPage } from './pages/Checkout'; // Redirect version
import { CheckoutPagePanel } from "./pages/CheckoutPanelVersion"; // Panel version
import { CheckoutSuccessPage } from "./pages/CheckoutSuccess";
import { TrackingPage } from "./pages/Tracking";
import { ProfilePage } from "./pages/Profile";
import { OrderHistoryPage } from "./pages/OrderHistory";
import { CheckoutPage } from "./pages/Checkout";

export default function App() {
	const { page, setPage } = useStore();

	// Check for payment return from external payment - runs on every page
	useEffect(() => {
		const urlParams = new URLSearchParams(window.location.search);
		const status = urlParams.get("status");
		const orderReference = urlParams.get("order_reference");

		// Only process if both parameters exist
		if (status === "success" && orderReference) {
			console.log(
				"Payment successful for order:",
				orderReference,
			);

			// Clear URL params immediately
			window.history.replaceState(
				{},
				"",
				window.location.pathname,
			);

			// Navigate to success page
			setPage("checkout_success");
		}
	}, [setPage]);

	// Hide navigation on checkout and checkout success pages
	const showNavigation =
		page !== "checkout" && page !== "checkout_success";

	return (
		<div className="relative h-dvh overflow-hidden bg-slate-50">
			{/* Page content */}
			{page === "home" && <HomePage />}
			{page === "cart" && <CartPage />}
			{page === "checkout" && <CheckoutPage />}
			{page === "checkout_success" && <CheckoutSuccessPage />}
			{page === "tracking" && <TrackingPage />}
			{page === "profile" && <ProfilePage />}
			{page === "order_history" && <OrderHistoryPage />}

			{/* Bottom navigation - hidden on checkout pages */}
			{showNavigation && <Navigation />}

			{/* Variant bottom sheet (portal-like, always rendered) */}
			<VariantSheet />

			{/* Cart error modal (always rendered, shown when error exists) */}
			<CartErrorModal />
		</div>
	);
}

