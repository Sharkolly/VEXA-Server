// import { Request, Response, NextFunction } from "express";

// export const AddProduct = async (
//   req: Request,
//   res: Response,
//   next: NextFunction
// ): Promise<Response> => {
//   try {
//     const { name, description, images, video } = req.body;
//     return res.status(201).json({
//       success: true,
//       message: "Product created successfully!",
//       data: { name, description, images, video },
//     });
//   } catch (error: any) {
//    next(error)
//   }
// };