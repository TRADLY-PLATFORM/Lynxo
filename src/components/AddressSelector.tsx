import { MapPin, Navigation, Edit, Trash2, Plus, Check, Home as HomeIcon } from "lucide-react";
import type { TradlyAddress } from "../lib/tradlyApi";

interface AddressSelectorProps {
	addresses: TradlyAddress[];
	selectedAddress: TradlyAddress | null;
	onSelectAddress: (address: TradlyAddress) => void;
	onAddAddress: () => void;
	onEditAddress: (address: TradlyAddress) => void;
	onDeleteAddress?: (addressId: number) => void;
	isLoading?: boolean;
}

export function AddressSelector({
	addresses,
	selectedAddress,
	onSelectAddress,
	onAddAddress,
	onEditAddress,
	onDeleteAddress,
	isLoading,
}: AddressSelectorProps) {
	if (isLoading) {
		return (
			<div className="space-y-3">
				{[1, 2, 3].map((i) => (
					<div key={i} className="bg-white rounded-2xl p-4 border border-slate-200 animate-pulse">
						<div className="flex items-center gap-3">
							<div className="w-5 h-5 rounded-full border-2 border-slate-300 animate-pulse" />
							<div className="flex-1 space-y-2">
								<div className="h-4 bg-slate-200 rounded w-1/3 animate-pulse" />
								<div className="h-3 bg-slate-200 rounded w-2/3 animate-pulse" />
								<div className="h-3 bg-slate-200 rounded w-1/2 animate-pulse" />
							</div>
						</div>
					</div>
				))}
			</div>
		);
	}

	if (addresses.length === 0) {
		return (
			<div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6 text-center border-2 border-dashed border-slate-300">
				<div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-3">
					<MapPin size={32} className="text-slate-400" />
				</div>
				<h3 className="text-base font-semibold text-slate-700 mb-2">No saved addresses</h3>
				<p className="text-sm text-slate-500 mb-4">Add a delivery address to get started</p>
				<button
					onClick={onAddAddress}
					className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-500 text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition-all shadow-lg shadow-primary-200 active:scale-105"
				>
					<Plus size={18} />
					Add New Address
				</button>
			</div>
		);
	}

	return (
		<div className="space-y-3">
			{/* Add New Address Button */}
			<button
				onClick={onAddAddress}
				className="w-full group relative overflow-hidden flex items-center justify-center gap-2 p-4 bg-gradient-to-r from-primary-50 to-primary-100 rounded-2xl border-2 border-dashed border-primary-300 text-primary-700 font-semibold hover:border-primary-400 hover:from-primary-100 hover:to-primary-150 transition-all duration-200"
			>
				<div className="absolute inset-0 bg-primary-200 opacity-0 group-hover:opacity-10 transition-opacity" />
				<Plus size={20} className="relative z-10" />
				<span className="relative z-10 text-sm font-semibold">Add New Address</span>
			</button>

			{/* Address List */}
			{addresses.map((address) => {
				const isSelected = selectedAddress?.id === address.id;
				const hasCoordinates = !!address.formatted_address?.includes("Lat") &&
					!!address.formatted_address?.includes("Lng");

				return (
					<div
						key={address.id}
						className={`relative group transition-all duration-300 ${
							isSelected
								? "scale-[1.02]"
								: "hover:scale-[1.01]"
						}`}
						onClick={() => onSelectAddress(address)}
					>
						{/* Outer ring for selected state */}
						{isSelected && (
							<div className="absolute -inset-[2px] bg-gradient-to-r from-primary-400 to-primary-600 rounded-2xl opacity-20 blur-sm animate-pulse" />
						)}

						{/* Main card */}
						<div className={`relative bg-white rounded-2xl p-4 border-2 transition-all duration-300 shadow-sm hover:shadow-md ${
							isSelected
								? "border-primary-500 bg-gradient-to-br from-primary-50 to-white shadow-lg shadow-primary-200/50"
								: "border-slate-200 hover:border-primary-300"
						}`}>
							{/* Selection indicator */}
							<div className="absolute top-4 right-4 z-10">
								<div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
									isSelected
										? "bg-primary-500 scale-110 shadow-lg shadow-primary-300"
										: "bg-slate-100 group-hover:bg-slate-200"
								}`}>
									{isSelected && (
										<Check size={16} className="text-white animate-check-in" />
									)}
								</div>
							</div>

							<div className="flex items-start gap-3 pr-10">
								{/* Location Icon */}
								<div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 ${
									isSelected
										? "bg-primary-500 text-white shadow-md"
										: "bg-gradient-to-br from-slate-100 to-slate-200 text-slate-600 group-hover:from-primary-50 group-hover:to-primary-100"
								}`}>
									{isSelected ? (
										<HomeIcon size={20} />
									) : (
										<MapPin size={18} />
									)}
								</div>

								{/* Address Details */}
								<div className="flex-1 min-w-0">
									{/* Name and badges */}
									<div className="flex items-center gap-2 mb-1.5">
										<h3 className={`font-bold text-base leading-tight ${
											isSelected ? "text-primary-700" : "text-slate-800"
										}`}>
											{address.name}
										</h3>
										{address.current_address && (
											<span className="inline-flex items-center px-2 py-0.5 bg-gradient-to-r from-primary-500 to-primary-600 text-white text-[10px] font-bold rounded-full shadow-sm">
												Default
											</span>
										)}
									</div>

									{/* Phone Number */}
									{address.phone_number && (
										<div className="flex items-center gap-1.5 mb-1">
											<div className="w-3 h-3 rounded-full bg-slate-200 flex items-center justify-center">
												<div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
											</div>
											<p className="text-xs text-slate-500 font-medium">{address.phone_number}</p>
										</div>
									)}

									{/* Address with proper formatting */}
									<div className="flex items-start gap-1.5 mb-1">
										<Navigation size={12} className={`flex-shrink-0 mt-0.5 ${
											isSelected ? "text-primary-500" : "text-slate-400"
										}`} />
										<p className={`text-xs leading-relaxed line-clamp-2 ${
											isSelected ? "text-slate-700 font-medium" : "text-slate-600"
										}`}>
											{address.address_line_1}
											{address.address_line_2 && address.address_line_2.trim() && `, ${address.address_line_2}`}
										</p>
									</div>

									{/* City, State Code, Country, Post Code */}
									{(address.city || address.state_code || address.country || address.post_code) && (
										<div className="flex flex-wrap items-center gap-1.5 mt-1">
											{address.city && (
												<span className="text-[10px] text-slate-500">
													{address.city}
												</span>
											)}
											{address.city && address.state_code && <span className="text-slate-300">•</span>}

											{address.state_code && (
												<span className="text-[10px] text-slate-500 font-semibold">
													{address.state_code}
												</span>
											)}
											{address.state_code && address.country && <span className="text-slate-300">•</span>}

											{address.country && (
												<span className="text-[10px] text-slate-500">
													{address.country_code || address.country}
												</span>
											)}
											{address.country && address.post_code && <span className="text-slate-300">•</span>}

											{address.post_code && (
												<span className="text-[10px] text-slate-500 font-medium">
													{address.post_code}
												</span>
											)}
										</div>
									)}

									{/* Coordinates indicator */}
									{hasCoordinates && (
										<div className="flex items-center gap-1.5 mt-1.5">
											<div className="w-1.5 h-1.5 rounded-full bg-primary-400 animate-pulse" />
											<p className="text-[10px] text-primary-600 font-semibold tracking-wide">
												LOCATION SAVED
											</p>
										</div>
									)}
								</div>
							</div>

							{/* Action buttons (visible on hover) */}
							<div className="absolute bottom-4 right-4 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
								<button
									onClick={(e) => {
										e.stopPropagation();
										onEditAddress(address);
									}}
									className="p-2.5 bg-white rounded-xl shadow-md border border-slate-200 hover:border-primary-300 hover:shadow-lg hover:shadow-primary-200 transition-all hover:-translate-y-0.5"
									title="Edit address"
								>
									<Edit size={14} className="text-slate-600 hover:text-primary-600" />
								</button>
								{onDeleteAddress && (
									<button
										onClick={(e) => {
											e.stopPropagation();
											if (confirm("Are you sure you want to delete this address?")) {
												onDeleteAddress(address.id);
											}
										}}
										className="p-2.5 bg-white rounded-xl shadow-md border border-slate-200 hover:border-red-300 hover:shadow-lg hover:shadow-red-200 transition-all hover:-translate-y-0.5"
										title="Delete address"
									>
										<Trash2 size={14} className="text-slate-600 hover:text-red-600" />
									</button>
								)}
							</div>
						</div>

						{/* Shine effect for selected state */}
						{isSelected && (
							<div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none">
								<div className="absolute top-0 left-0 right-0 h-full bg-gradient-to-b from-white/50 to-transparent opacity-50" />
							</div>
						)}
					</div>
				);
			})}
		</div>
	);
}