import { OrderStatus, UserRole } from '../types/database';

/**
 * Legal transition state map for orders
 */
export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['placed', 'accepted', 'rejected', 'cancelled'],
  placed: ['accepted', 'rejected', 'cancelled'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['served', 'cancelled'],
  served: ['completed'],
  completed: [],
  rejected: [],
  cancelled: [],
};

/**
 * Checks if transitioning from current status to next status is legal
 */
export function isValidStatusTransition(
  fromStatus: OrderStatus,
  toStatus: OrderStatus
): boolean {
  if (fromStatus === toStatus) return true;
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

/**
 * Checks role-based permission to advance order status
 */
export function canRoleAdvanceStatus(
  role: UserRole,
  fromStatus: OrderStatus,
  toStatus: OrderStatus
): boolean {
  if (!isValidStatusTransition(fromStatus, toStatus)) {
    return false;
  }

  // Admin has full authorization
  if (role === 'admin') return true;

  // Kitchen can only move accepted -> preparing, and preparing -> ready
  if (role === 'kitchen') {
    return (
      (fromStatus === 'accepted' && toStatus === 'preparing') ||
      (fromStatus === 'preparing' && toStatus === 'ready')
    );
  }

  // Waiter can accept new orders, cancel, or mark ready orders as served
  if (role === 'waiter') {
    if (fromStatus === 'placed' && (toStatus === 'accepted' || toStatus === 'rejected')) {
      return true;
    }
    if (fromStatus === 'ready' && toStatus === 'served') {
      return true;
    }
    if (toStatus === 'cancelled') {
      return true;
    }
    return false;
  }

  return false;
}

/**
 * UI labels, colors, and progress order for OrderStatus
 */
export function getStatusConfig(status: OrderStatus): {
  label: string;
  labelUr?: string;
  stepIndex: number;
  colorClass: string;
  bgClass: string;
  badgeClass: string;
  description: string;
} {
  switch (status) {
    case 'placed':
      return {
        label: 'Order Placed',
        stepIndex: 1,
        colorClass: 'text-[#7A6455]',
        bgClass: 'bg-[#F3EBE0]',
        badgeClass: 'status-placed border border-[#E8DCCB]',
        description: 'Waiting for kitchen confirmation',
      };
    case 'accepted':
      return {
        label: 'Accepted',
        stepIndex: 2,
        colorClass: 'text-[#B98A5E]',
        bgClass: 'bg-[#F5EDE4]',
        badgeClass: 'status-accepted border border-[#E8DCCB]',
        description: 'Order confirmed by restaurant captain',
      };
    case 'preparing':
      return {
        label: 'Preparing',
        stepIndex: 3,
        colorClass: 'text-[#B88319]',
        bgClass: 'bg-[#FDF4DC]',
        badgeClass: 'status-preparing border border-[#F3E1B5]',
        description: 'Chefs are cooking fresh on the charcoal & woks',
      };
    case 'ready':
      return {
        label: 'Ready for Service',
        stepIndex: 4,
        colorClass: 'text-[#5E7242]',
        bgClass: 'bg-[#EDF2E8]',
        badgeClass: 'status-ready border border-[#D5E2CC]',
        description: 'Food is plated and waiter is delivering to your hut',
      };
    case 'served':
      return {
        label: 'Served',
        stepIndex: 5,
        colorClass: 'text-[#6B4A32]',
        bgClass: 'bg-[#EFEAE3]',
        badgeClass: 'status-served border border-[#E8DCCB]',
        description: 'Delivered to your bamboo dining hut. Enjoy your meal!',
      };
    case 'rejected':
      return {
        label: 'Rejected',
        stepIndex: -1,
        colorClass: 'text-[#C2674A]',
        bgClass: 'bg-[#F9EBE6]',
        badgeClass: 'status-cancelled border border-[#F0D0C7]',
        description: 'Order could not be accepted',
      };
    case 'pending':
      return {
        label: 'Processing',
        stepIndex: 0,
        colorClass: 'text-[#7A6455]',
        bgClass: 'bg-[#F3EBE0]',
        badgeClass: 'status-placed border border-[#E8DCCB]',
        description: 'Order is being registered',
      };
    case 'completed':
      return {
        label: 'Completed & Paid',
        stepIndex: 6,
        colorClass: 'text-[#7A8B5C]',
        bgClass: 'bg-[#EDF2E8]',
        badgeClass: 'status-ready border border-[#D5E2CC]',
        description: 'Bill settled and dining session closed',
      };
    default:
      return {
        label: 'Order Placed',
        stepIndex: 1,
        colorClass: 'text-[#7A6455]',
        bgClass: 'bg-[#F3EBE0]',
        badgeClass: 'status-placed border border-[#E8DCCB]',
        description: 'Order status updated',
      };
  }
}
