import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { StoreSubscriptionStatus } from '../../common/enums/store.enum';
import { Designer } from './entities/designer.entity';
import { StoreSubscription } from './entities/store-subscription.entity';

/**
 * Images a seller may attach to a listing before they have rented space.
 *
 * Drafting is deliberately allowed without a subscription — a seller should be
 * able to prepare stock and see what the platform looks like before paying.
 * The allowance is small so the draft state cannot be used as free hosting.
 */
export const UNSUBSCRIBED_IMAGE_ALLOWANCE = 3;

/** Everything a listing operation needs to know about a seller's tenancy. */
export interface SellerSpace {
  designer: Designer;
  subscription: StoreSubscription | null;
  hasActiveSpace: boolean;
  /** Images permitted per listing. Falls back to the draft allowance. */
  imageAllowance: number;
  /** Published listings permitted. `null` means unlimited. */
  listingLimit: number | null;
}

@Injectable()
export class DesignersService {
  constructor(
    @InjectRepository(Designer)
    private readonly designers: Repository<Designer>,
    @InjectRepository(StoreSubscription)
    private readonly subscriptions: Repository<StoreSubscription>,
  ) {}

  findStorefrontByUser(userId: string): Promise<Designer | null> {
    return this.designers.findOne({ where: { userId } });
  }

  /**
   * Any customer may open a storefront, but a listing must belong to one.
   * This is the boundary between "shopper" and "seller".
   */
  async requireStorefront(userId: string): Promise<Designer> {
    const designer = await this.findStorefrontByUser(userId);

    if (!designer) {
      throw new ForbiddenException(
        'Open a storefront before creating listings',
      );
    }

    return designer;
  }

  /**
   * Resolves the tenancy backing a storefront.
   *
   * The subscription row is the source of truth; `Designer.activeSubscriptionId`
   * is only a denormalised pointer, so it is verified rather than trusted.
   */
  async getSpace(designer: Designer): Promise<SellerSpace> {
    const subscription = designer.activeSubscriptionId
      ? await this.subscriptions.findOne({
          where: { id: designer.activeSubscriptionId },
          relations: { plan: true },
        })
      : null;

    const isCurrent =
      subscription !== null &&
      subscription.status === StoreSubscriptionStatus.ACTIVE &&
      subscription.endsAt !== null &&
      subscription.endsAt.getTime() > Date.now();

    return {
      designer,
      subscription: isCurrent ? subscription : null,
      hasActiveSpace: isCurrent,
      imageAllowance:
        isCurrent && subscription
          ? subscription.plan.imagesPerListing
          : UNSUBSCRIBED_IMAGE_ALLOWANCE,
      listingLimit:
        isCurrent && subscription ? subscription.plan.listingLimit : 0,
    };
  }

  /**
   * Publishing requires paid space. Signalled as 402 rather than 403 because
   * the caller is not forbidden — they simply have an unpaid tenancy, and the
   * client should route them to the plans page rather than an error state.
   */
  requirePaidSpace(space: SellerSpace): StoreSubscription {
    if (!space.hasActiveSpace || !space.subscription) {
      throw new HttpException(
        'Your store space is not active. Rent a space to publish listings.',
        HttpStatus.PAYMENT_REQUIRED,
      );
    }

    return space.subscription;
  }
}
