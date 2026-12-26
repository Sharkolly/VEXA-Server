import Vendor from "../models/Vendor";
import Category from "../models/Category";
import Person from "../models/User";
import {
  VENDORSIGNUPTODBTYPE,
  RETURNTYPE_VENDORSIGNUPTODBTYPE,
  RETURNTYPE_USERSIGNUPTODBTYPE,
  USERSIGNUPTODBTYPE,
} from "../types/auth.types.js";

export const USERSIGNUPTODB = async ({
  email,
  hashedPassword,
  firstName,
  lastName,
}: USERSIGNUPTODBTYPE): Promise<RETURNTYPE_USERSIGNUPTODBTYPE> => {
  const saveToDatabase = await new Person({
    email: email.toLowerCase(),
    password: hashedPassword,
    firstName,
    lastName,
  });

  const user = await saveToDatabase.save();
  const userIdToString = await user._id.toString();
  return { userIdToString };
};
export const VENDORSIGNUPTODB = async ({
  hashedPassword,
  email,
  firstName,
  lastName,
  phoneNumber,
  newBusinessName,
  selectedCategoryAndSubCategory,
  bankName,
  accountNumber,
  accountName,
  businessDescription,
  subaccount_code,
  businessAddress,
  businessCacNumber,
  registeredBusinessName,
}: VENDORSIGNUPTODBTYPE): Promise<RETURNTYPE_VENDORSIGNUPTODBTYPE> => {
  const categories = selectedCategoryAndSubCategory.map(
    (cat: { category: string }) => cat.category,
  );

  const newCategories = [...new Set(categories)];

  const subCategories = selectedCategoryAndSubCategory.map(
    (cat: { subCategory: string }) => cat.subCategory,
  );

  const saveToDatabase = await new Vendor({
    email: email.toLowerCase(),
    password: hashedPassword,
    firstName,
    lastName,
    phoneNumber,
    businessName: newBusinessName,
    categories: newCategories,
    subCategories,
    accountNumber,
    bankName: bankName.name,
    bankCode: bankName.code,
    accountName,
    businessDescription,
    paystackSubaccountCode: subaccount_code,
    businessAddress,
    businessCacNumber,
    registeredBusinessName,
  });

  const vendor = await saveToDatabase.save();
  const vendorIdToString = await vendor._id.toString();

  const selectedCategoryAndSubCategor = categories
    .map((cat: string, index: number) => ({
      category: cat,
      subCategory: subCategories[index],
    }))
    .filter(
      (
        item: { category: string; subCategory: string },
        index: number,
        self: any,
      ) =>
        index ===
        self.findIndex(
          (t: { category: string; subCategory: string }) =>
            t.category === item.category && t.subCategory === item.subCategory,
        ),
    );

  await Promise.all(
    selectedCategoryAndSubCategor.map(async (item) => {
      await Category.updateOne(
        {
          slug: item.category,
          "subCategories.slug": item.subCategory,
        },
        {
          $set: {
            "subCategories.$.vendor": vendor._id,
          },
        },
      );
    }),
  );

  return { vendorIdToString };
};

export const checkUserExists = async (email: string) => {
  const checkIfUserExist = await Person.findOne({ email: email.toLowerCase() });
  return checkIfUserExist;
};
export const checkVendorExists = async (email: string) => {
  const checkIfVendorExist = await Vendor.findOne({
    email: email.toLowerCase(),
  });
  return checkIfVendorExist;
};

export const get_user_details = async (userId: string) => {
  const user = await Person.findById(userId).select("-password");
  return user;
};
export const get_vendor_details = async (userId: string) => {
  const user = await Vendor.findById(userId).select("-password");
  return user;
};
