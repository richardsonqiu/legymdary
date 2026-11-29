import {
  mealCreatedResponseSchema,
  menuResponseSchema,
  okResponseSchema,
  type LogMenuItemRequest,
  type MealCreatedResponse,
  type MenuItemInput,
  type MenuResponse,
  type OkResponse,
  type PinMealRequest,
} from "./food";
import type { Requester } from "./progress-client";

/** Client methods for My menu (a web feature the phone lacked). Spread into the client in client.ts. */
export function foodMethods(request: Requester) {
  return {
    menu: (): Promise<MenuResponse> => request("GET", "/api/v1/menu", menuResponseSchema),
    saveMenuItem: (body: MenuItemInput): Promise<OkResponse> => request("POST", "/api/v1/menu", okResponseSchema, body),
    /** Copies a logged meal into My menu. Already there: no change. Menu full (40): 400. */
    pinMeal: (body: PinMealRequest): Promise<OkResponse> => request("POST", "/api/v1/menu/pin", okResponseSchema, body),
    removeMenuItem: (id: number): Promise<OkResponse> => request("DELETE", `/api/v1/menu/${id}`, okResponseSchema, {}),
    logMenuItem: (id: number, body: LogMenuItemRequest): Promise<MealCreatedResponse> => request("POST", `/api/v1/menu/${id}/log`, mealCreatedResponseSchema, body),
  };
}
