import { useState, useEffect, useRef } from "react";
import {
	MapPin,
	Navigation,
	Home,
	Building2,
	X,
	ChevronDown,
} from "lucide-react";
import type {
	TradlyAddress,
	TradlyCountry,
	TradlyState,
} from "../lib/tradlyApi";
import { getCountries, getStates } from "../lib/tradlyApi";

interface AddressFormProps {
	onSubmit: (data: AddressFormData) => void;
	onCancel: () => void;
	initialData?: TradlyAddress;
	isLoading?: boolean;
}

export interface AddressFormData {
	name: string;
	phone_number: string;
	dial_code?: string;
	address_line_1: string;
	address_line_2?: string;
	landmark?: string;
	city?: string;
	state: string;
	state_code?: string;
	post_code: string;
	country: string;
	country_code?: string;
	house_number?: string;
	country_id?: number;
	state_id?: number;
	type: "shipping_address";
	coordinates?: {
		latitude: number;
		longitude: number;
	};
}

export function AddressForm({
	onSubmit,
	onCancel,
	initialData,
	isLoading,
}: AddressFormProps) {
	const bottomSheetRef = useRef<HTMLDivElement>(null);
	const backdropRef = useRef<HTMLDivElement>(null);

	// Close dropdowns when clicking outside
	useEffect(() => {
		const handleBackdropClick = (event: MouseEvent) => {
			if (event.target === backdropRef.current) {
				onCancel();
			}
		};

		const backdropElement = backdropRef.current;
		if (backdropElement) {
			backdropElement.addEventListener(
				"click",
				handleBackdropClick,
			);
			return () =>
				backdropElement.removeEventListener(
					"click",
					handleBackdropClick,
				);
		}
	}, [onCancel]);

	const [formData, setFormData] = useState<AddressFormData>(() => {
		if (initialData) {
			// Parse phone number to extract dial code and number
			let phone_number = initialData.phone_number || "";
			let dial_code = "";

			// Try to extract dial code from existing phone number
			if (phone_number) {
				// Match patterns like: "+880 1234567890" or "+8801234567890"
				const match = phone_number.match(/^\+(\d+)[\s]?(\d+)$/);
				if (match) {
					dial_code = `+${match[1]}`;
					phone_number = match[2];
				}
			}

			return {
				name: initialData.name || "",
				phone_number,
				address_line_1: initialData.address_line_1 || "",
				address_line_2: initialData.address_line_2 || "",
				landmark: undefined,
				city: "",
				state: initialData.state || "",
				post_code: String(initialData.post_code || ""),
				country: initialData.country || "",
				country_code: initialData.country_code,
				dial_code,
				country_id: undefined,
				state_id: undefined,
				house_number: undefined,
				type: "shipping_address" as const,
			};
		}
		return {
			name: "",
			phone_number: "",
			dial_code: "",
			address_line_1: "",
			address_line_2: "",
			landmark: undefined,
			city: "",
			state: "",
			post_code: "",
			country: "",
			country_code: undefined,
			country_id: undefined,
			state_id: undefined,
			house_number: undefined,
			type: "shipping_address" as const,
		};
	});

	const [selectedCountryId, setSelectedCountryId] = useState<
		number | null
	>(null);
	const [selectedStateId, setSelectedStateId] = useState<number | null>(
		null,
	);
	const [selectedDialCode, setSelectedDialCode] = useState<string>("");

	const [countries, setCountries] = useState<TradlyCountry[]>([]);
	const [states, setStates] = useState<TradlyState[]>([]);
	const [countriesLoading, setCountriesLoading] = useState(false);
	const [statesLoading, setStatesLoading] = useState(false);
	const [geoLoading, setGeoLoading] = useState(false);
	const [errors, setErrors] = useState<
		Partial<Record<keyof AddressFormData, string>>
	>({});
	const [showCountryDropdown, setShowCountryDropdown] = useState(false);
	const [showStateDropdown, setShowStateDropdown] = useState(false);
	const [showDialCodeDropdown, setShowDialCodeDropdown] = useState(false);

	const selectedCountry = countries.find(
		(c) => c.id === selectedCountryId,
	);
	const selectedState = states.find((s) => s.id === selectedStateId);

	const countryDropdownRef = useRef<HTMLDivElement>(null);
	const stateDropdownRef = useRef<HTMLDivElement>(null);
	const dialCodeDropdownRef = useRef<HTMLDivElement>(null);

	// Close country dropdown when clicking outside
	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (
				countryDropdownRef.current &&
				!countryDropdownRef.current.contains(
					event.target as Node,
				)
			) {
				setShowCountryDropdown(false);
			}
		};

		if (showCountryDropdown) {
			document.addEventListener("mousedown", handleClickOutside);
			return () =>
				document.removeEventListener(
					"mousedown",
					handleClickOutside,
				);
		}
	}, [showCountryDropdown]);

	// Close state dropdown when clicking outside
	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (
				stateDropdownRef.current &&
				!stateDropdownRef.current.contains(
					event.target as Node,
				)
			) {
				setShowStateDropdown(false);
			}
		};

		if (showStateDropdown) {
			document.addEventListener("mousedown", handleClickOutside);
			return () =>
				document.removeEventListener(
					"mousedown",
					handleClickOutside,
				);
		}
	}, [showStateDropdown]);

	// Close dial code dropdown when clicking outside
	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (
				dialCodeDropdownRef.current &&
				!dialCodeDropdownRef.current.contains(
					event.target as Node,
				)
			) {
				setShowDialCodeDropdown(false);
			}
		};

		if (showDialCodeDropdown) {
			document.addEventListener("mousedown", handleClickOutside);
			return () =>
				document.removeEventListener(
					"mousedown",
					handleClickOutside,
				);
		}
	}, [showDialCodeDropdown]);

	// Fetch countries on mount
	useEffect(() => {
		let cancelled = false;
		setCountriesLoading(true);
		setCountriesError(null);

		getCountries()
			.then((fetchedCountries) => {
				if (!cancelled) {
					setCountries(fetchedCountries);

					// Auto-select default country if no initial data
					if (
						!initialData &&
						fetchedCountries.length > 0
					) {
						const defaultCountry =
							fetchedCountries.find(
								(c) => c.default,
							) || fetchedCountries[0];
						setSelectedCountryId(
							defaultCountry.id,
						);
						handleCountryChange(
							defaultCountry.id,
						);
					}
				}
			})
			.catch((err) => {
				if (!cancelled) {
					setCountriesError(
						err instanceof Error
							? err.message
							: "Failed to load countries",
					);
				}
			})
			.finally(() => {
				if (!cancelled) setCountriesLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, [initialData]);

	// Set dial code from parsed phone number when editing
	useEffect(() => {
		if (formData.dial_code) {
			setSelectedDialCode(formData.dial_code);
		}
	}, [formData.dial_code]);

	const [countriesError, setCountriesError] = useState<string | null>(
		null,
	);

	const handleCountryChange = (countryId: number) => {
		setSelectedCountryId(countryId);
		const country = countries.find((c) => c.id === countryId);
		if (country) {
			setFormData((prev) => ({
				...prev,
				country: country.name,
				country_code: country.code2,
				country_id: country.id,
				state: "",
				state_code: "",
				state_id: undefined,
			}));
			// Ensure dial_code has "+" prefix
			const dialCode = country.dial_code.startsWith('+')
				? country.dial_code
				: `+${country.dial_code}`;
			setSelectedDialCode(dialCode);
			setSelectedStateId(null);

			// Fetch states for this country
			setStatesLoading(true);
			getStates(country.id)
				.then((fetchedStates) => {
					setStates(fetchedStates);
				})
				.catch((err) => {
					console.error("Failed to load states:", err);
					setStates([]);
				})
				.finally(() => {
					setStatesLoading(false);
				});
		}
	};

	const handleStateChange = (stateId: number) => {
		setSelectedStateId(stateId);
		const state = states.find((s) => s.id === stateId);
		if (state) {
			setFormData((prev) => ({
				...prev,
				state: state.name,
				state_code: state.code,
				state_id: state.id,
			}));
		}
		setShowStateDropdown(false);
	};

	const handleInputChange = (
		field: keyof AddressFormData,
		value: string,
	) => {
		setFormData((prev) => ({ ...prev, [field]: value }));
		setErrors((prev) => ({ ...prev, [field]: undefined }));
	};

	const handleGetCurrentLocation = () => {
		if (!navigator.geolocation) {
			setErrors((prev) => ({
				...prev,
				address_line_1:
					"Geolocation is not supported on this device/browser.",
			}));
			return;
		}

		setGeoLoading(true);
		navigator.geolocation.getCurrentPosition(
			(position) => {
				const lat = Number(
					position.coords.latitude.toFixed(6),
				);
				const lng = Number(
					position.coords.longitude.toFixed(6),
				);

				setFormData((prev) => ({
					...prev,
					coordinates: {
						latitude: lat,
						longitude: lng,
					},
					address_line_1: `Lat ${lat}, Lng ${lng}`,
				}));
				setGeoLoading(false);
				setErrors((prev) => ({
					...prev,
					address_line_1: undefined,
				}));
			},
			(error) => {
				setGeoLoading(false);
				setErrors((prev) => ({
					...prev,
					address_line_1:
						error.message ||
						"Unable to get current location.",
				}));
			},
			{
				enableHighAccuracy: true,
				timeout: 12000,
				maximumAge: 300000,
			},
		);
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		// Validation
		const newErrors: Partial<Record<keyof AddressFormData, string>> =
			{};
		if (!formData.name.trim()) newErrors.name = "Name is required";
		if (!formData.phone_number.trim())
			newErrors.phone_number = "Phone number is required";
		if (!formData.address_line_1.trim())
			newErrors.address_line_1 = "Address is required";
		if (!formData.post_code.trim())
			newErrors.post_code = "Post code is required";
		if (!selectedCountryId) newErrors.country = "Country is required";
		if (states.length > 0 && !selectedStateId)
			newErrors.state = "State is required";

		if (Object.keys(newErrors).length > 0) {
			setErrors(newErrors);
			return;
		}

		// Combine dial code and phone number (no space)
		const combinedPhoneNumber =
			selectedDialCode && formData.phone_number.trim()
				? `${selectedDialCode}${formData.phone_number.trim()}`
				: formData.phone_number;

		// Filter out empty optional fields before submitting
		const submitData: AddressFormData = {
			name: formData.name,
			phone_number: combinedPhoneNumber,
			dial_code: selectedDialCode,
			address_line_1: formData.address_line_1,
			state: formData.state,
			post_code: formData.post_code,
			country: formData.country,
			type: "shipping_address",
			// Only include optional fields if they have values
			...(formData.address_line_2 && formData.address_line_2.trim() && { address_line_2: formData.address_line_2.trim() }),
			...(formData.landmark && formData.landmark.trim() && { landmark: formData.landmark.trim() }),
			...(formData.city && formData.city.trim() && { city: formData.city.trim() }),
			...(formData.state_code && { state_code: formData.state_code }),
			...(formData.country_code && { country_code: formData.country_code }),
			...(formData.coordinates && { coordinates: formData.coordinates }),
		};

		onSubmit(submitData);
	};

	return (
		<div
			ref={backdropRef}
			className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center"
		>
			{/* Bottom Sheet */}
			<div
				ref={bottomSheetRef}
				className="bg-white rounded-t-3xl w-full max-h-[80vh] overflow-hidden flex flex-col animate-slide-up shadow-2xl mx-auto max-w-[430px]"
			>
				{/* Header */}
				<div className="px-4 py-4 border-b border-slate-100 flex-shrink-0">
					<div className="flex items-center justify-between mb-2">
						<h2 className="text-xl font-black text-slate-900">
							{initialData
								? "Edit Address"
								: "Add New Address"}
						</h2>
						<button
							onClick={onCancel}
							className="p-2 hover:bg-slate-100 rounded-full transition-colors"
						>
							<X
								size={20}
								className="text-slate-500"
							/>
						</button>
					</div>
					<p className="text-sm text-slate-500">
						Enter your delivery address details
					</p>
				</div>

				{/* Scrollable Form */}
				<form
					onSubmit={handleSubmit}
					className="flex-1 overflow-y-auto scrollbar-hide px-4 py-4 space-y-4"
				>
					{/* Name */}
					<div>
						<label className="block text-sm font-semibold text-slate-700 mb-2">
							Full Name *
						</label>
						<div className="relative">
							<Navigation
								size={18}
								className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
							/>
							<input
								type="text"
								value={formData.name}
								onChange={(e) =>
									handleInputChange(
										"name",
										e.target
											.value,
									)
								}
								placeholder="John Doe"
								className={`w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl text-sm outline-none transition-all ${
									errors.name
										? "ring-2 ring-red-300"
										: "focus:ring-2 focus:ring-primary-300"
								}`}
							/>
						</div>
						{errors.name && (
							<p className="text-red-500 text-xs mt-1">
								{errors.name}
							</p>
						)}
					</div>

					{/* Phone Number */}
					<div>
						<label className="block text-sm font-semibold text-slate-700 mb-2">
							Phone Number *
						</label>
						<div className="flex gap-2">
							{/* Dial Code Dropdown */}
							<div
								className="relative"
								ref={
									dialCodeDropdownRef
								}
							>
								<button
									type="button"
									onClick={() =>
										setShowDialCodeDropdown(
											!showDialCodeDropdown,
										)
									}
									className={`px-3 py-3 bg-slate-50 rounded-xl text-sm outline-none transition-all flex items-center gap-1 min-w-[100px] ${
										errors.phone_number
											? "ring-2 ring-red-300"
											: "focus:ring-2 focus:ring-primary-300"
									}`}
								>
									<span className="text-slate-700">
										{selectedDialCode ||
											"Code"}
									</span>
									<ChevronDown
										size={14}
										className={`text-slate-400 transition-transform flex-shrink-0 ${showDialCodeDropdown ? "rotate-180" : ""}`}
									/>
								</button>

								{showDialCodeDropdown && (
									<div className="absolute bottom-full left-0 right-0 mb-1 bg-white rounded-xl shadow-lg border border-slate-200 max-h-60 overflow-y-auto z-10">
										{countries.map(
											(
												country,
											) => (
												<button
													key={
														country.id
													}
													type="button"
													onClick={() => {
														// Ensure dial_code has "+" prefix
														const dialCode = country.dial_code.startsWith('+')
															? country.dial_code
															: `+${country.dial_code}`;
														setSelectedDialCode(
															dialCode,
														);
														setShowDialCodeDropdown(
															false,
														);
													}}
													className="w-full px-3 py-2 text-left hover:bg-slate-50 transition-colors flex items-center gap-2 text-sm"
												>
													<span className="text-slate-500">
														{country.dial_code.startsWith('+')
															? country.dial_code
															: `+${country.dial_code}`}
													</span>
													<span className="text-slate-700 truncate">
														{
															country.name
														}
													</span>
												</button>
											),
										)}
									</div>
								)}
							</div>

							{/* Phone Number Input */}
							<div className="relative flex-1">
								<Home
									size={18}
									className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
								/>
								<input
									type="tel"
									value={
										formData.phone_number
									}
									onChange={(e) =>
										handleInputChange(
											"phone_number",
											e
												.target
												.value,
										)
									}
									placeholder="1234-567890"
									className={`w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl text-sm outline-none transition-all ${
										errors.phone_number
											? "ring-2 ring-red-300"
											: "focus:ring-2 focus:ring-primary-300"
									}`}
								/>
							</div>
						</div>
						{errors.phone_number && (
							<p className="text-red-500 text-xs mt-1">
								{errors.phone_number}
							</p>
						)}
					</div>

					{/* Address Line 1 */}
					<div>
						<label className="block text-sm font-semibold text-slate-700 mb-2">
							Address Line 1 *
						</label>
						<div className="relative">
							<MapPin
								size={18}
								className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
							/>
							<input
								type="text"
								value={
									formData.address_line_1
								}
								onChange={(e) =>
									handleInputChange(
										"address_line_1",
										e.target
											.value,
									)
								}
								placeholder="Street address, P.O. box, etc."
								className={`w-full pl-10 pr-12 py-3 bg-slate-50 rounded-xl text-sm outline-none transition-all ${
									errors.address_line_1
										? "ring-2 ring-red-300"
										: "focus:ring-2 focus:ring-primary-300"
								}`}
							/>
							<button
								type="button"
								onClick={
									handleGetCurrentLocation
								}
								disabled={geoLoading}
								className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-500 hover:text-primary-600 disabled:opacity-50"
							>
								{geoLoading ? (
									<div className="animate-spin w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full" />
								) : (
									<Navigation
										size={18}
									/>
								)}
							</button>
						</div>
						{errors.address_line_1 && (
							<p className="text-red-500 text-xs mt-1">
								{errors.address_line_1}
							</p>
						)}
					</div>

					{/* Address Line 2 */}
					<div>
						<label className="block text-sm font-semibold text-slate-700 mb-2">
							Address Line 2 (Optional)
						</label>
						<div className="relative">
							<Building2
								size={18}
								className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
							/>
							<input
								type="text"
								value={
									formData.address_line_2
								}
								onChange={(e) =>
									handleInputChange(
										"address_line_2",
										e.target
											.value,
									)
								}
								placeholder="Apartment, suite, unit, building, floor, etc."
								className="w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-300 transition-all"
							/>
						</div>
					</div>

					{/* Landmark (Optional) */}
					<div>
						<label className="block text-sm font-semibold text-slate-700 mb-2">
							Landmark (Optional)
						</label>
						<input
							type="text"
							value={formData.landmark || ""}
							onChange={(e) =>
								handleInputChange(
									"landmark",
									e.target.value,
								)
							}
							placeholder="Near famous place, metro station, etc."
							className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-300 transition-all"
						/>
					</div>

					{/* City (Optional) */}
					<div>
						<label className="block text-sm font-semibold text-slate-700 mb-2">
							City (Optional)
						</label>
						<input
							type="text"
							value={formData.city || ""}
							onChange={(e) =>
								handleInputChange(
									"city",
									e.target.value,
								)
							}
							placeholder="City name"
							className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-300 transition-all"
						/>
					</div>

					{/* Country, State, Post Code - Same Line */}
					<div className="grid grid-cols-3 gap-3">
						{/* Country Dropdown */}
						<div>
							<label className="block text-sm font-semibold text-slate-700 mb-2">
								Country *
							</label>
							{countriesLoading ? (
								<div className="w-full px-3 py-3 bg-slate-50 rounded-xl text-sm text-slate-400">
									Loading...
								</div>
							) : countriesError ? (
								<div className="w-full px-3 py-3 bg-red-50 rounded-xl text-sm text-red-500">
									Error
								</div>
							) : (
								<div
									className="relative"
									ref={
										countryDropdownRef
									}
								>
									<button
										type="button"
										onClick={() =>
											setShowCountryDropdown(
												!showCountryDropdown,
											)
										}
										className={`w-full px-3 py-3 bg-slate-50 rounded-xl text-xs text-left outline-none transition-all flex items-center justify-between ${
											errors.country
												? "ring-2 ring-red-300"
												: "focus:ring-2 focus:ring-primary-300"
										}`}
									>
										<span className="truncate flex-1">
											{selectedCountry
												? selectedCountry.name
												: "Select Country"}
										</span>
										<ChevronDown
											size={
												14
											}
											className={`text-slate-400 transition-transform flex-shrink-0 ${showCountryDropdown ? "rotate-180" : ""}`}
										/>
									</button>

									{showCountryDropdown && (
										<div className="absolute bottom-full left-0 right-0 mb-1 bg-white rounded-xl shadow-lg border border-slate-200 max-h-60 overflow-y-auto z-10">
											{countries.map(
												(
													country,
												) => (
													<button
														key={
															country.id
														}
														type="button"
														onClick={() => {
															handleCountryChange(
																country.id,
															);
															setShowCountryDropdown(
																false,
															);
														}}
														className="w-full px-3 py-2 text-left hover:bg-slate-50 transition-colors flex items-center gap-2 text-xs"
													>
														<span className="text-xs">
															{country.flag_url
																? "🏳"
																: ""}
														</span>
														<span className="text-slate-700">
															{
																country.name
															}
														</span>
													</button>
												),
											)}
										</div>
									)}
								</div>
							)}
						</div>

						{/* State/Province Dropdown */}
						{selectedCountry ? (
							<div>
								<label className="block text-sm font-semibold text-slate-700 mb-2">
									State *
								</label>
								{statesLoading ? (
									<div className="w-full px-3 py-3 bg-slate-50 rounded-xl text-sm text-slate-400">
										Loading...
									</div>
								) : states.length ===
								  0 ? (
									<div className="w-full px-3 py-3 bg-slate-50 rounded-xl text-xs text-slate-400">
										N/A
									</div>
								) : (
									<div
										className="relative"
										ref={
											stateDropdownRef
										}
									>
										<button
											type="button"
											onClick={() =>
												setShowStateDropdown(
													!showStateDropdown,
												)
											}
											className={`w-full px-3 py-3 bg-slate-50 rounded-xl text-xs text-left outline-none transition-all flex items-center justify-between ${
												errors.state
													? "ring-2 ring-red-300"
													: "focus:ring-2 focus:ring-primary-300"
											}`}
										>
											<span className="truncate flex-1">
												{selectedState
													? selectedState.name
													: "Select State"}
											</span>
											<ChevronDown
												size={
													14
												}
												className={`text-slate-400 transition-transform flex-shrink-0 ${showStateDropdown ? "rotate-180" : ""}`}
											/>
										</button>

										{showStateDropdown && (
											<div className="absolute bottom-full left-0 right-0 mb-1 bg-white rounded-xl shadow-lg border border-slate-200 max-h-60 overflow-y-auto z-10">
												{states.map(
													(
														state,
													) => (
														<button
															key={
																state.id
															}
															type="button"
															onClick={() => {
																handleStateChange(
																	state.id,
																);
																setShowStateDropdown(
																	false,
																);
															}}
															className="w-full px-3 py-2 text-left hover:bg-slate-50 transition-colors text-xs text-slate-700"
														>
															{
																state.code
															}
														</button>
													),
												)}
											</div>
										)}
									</div>
								)}
							</div>
						) : (
							<div>
								<label className="block text-sm font-semibold text-slate-700 mb-2">
									State *
								</label>
								<div className="w-full px-3 py-3 bg-slate-100 rounded-xl text-xs text-slate-400">
									-
								</div>
							</div>
						)}

						{/* Post Code */}
						<div>
							<label className="block text-sm font-semibold text-slate-700 mb-2">
								Post Code *
							</label>
							<input
								type="text"
								value={
									formData.post_code
								}
								onChange={(e) =>
									handleInputChange(
										"post_code",
										e.target
											.value,
									)
								}
								placeholder="12345"
								className={`w-full px-3 py-3 bg-slate-50 rounded-xl text-xs outline-none transition-all ${
									errors.post_code
										? "ring-2 ring-red-300"
										: "focus:ring-2 focus:ring-primary-300"
								}`}
							/>
						</div>
					</div>

					{/* Error messages for all three fields */}
					<div className="flex gap-2">
						{errors.country && (
							<p className="text-red-500 text-xs">
								{errors.country}
							</p>
						)}
						{errors.state && (
							<p className="text-red-500 text-xs">
								{errors.state}
							</p>
						)}
						{errors.post_code && (
							<p className="text-red-500 text-xs">
								{errors.post_code}
							</p>
						)}
					</div>

					{/* Action Buttons */}
					<div className="flex gap-3 pt-4 pb-8">
						<button
							type="button"
							onClick={onCancel}
							disabled={isLoading}
							className="flex-1 py-3 px-6 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-50"
						>
							Cancel
						</button>
						<button
							type="submit"
							disabled={isLoading}
							className="flex-1 py-3 px-6 rounded-xl font-semibold text-white bg-primary-500 hover:bg-primary-600 transition-colors disabled:opacity-50 shadow-lg shadow-primary-200"
						>
							{isLoading
								? "Saving..."
								: initialData
									? "Update Address"
									: "Save Address"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}

