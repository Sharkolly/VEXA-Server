export type USERSIGNUPTODBTYPE = {
  email: string;
  hashedPassword: string;
  firstName: string;
  lastName: string;
};
export type VENDORSIGNUPTODBTYPE = {
  hashedPassword: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: number;
  newBusinessName: string;
  selectedCategoryAndSubCategory: {
    category: string;
    subCategory: string;
  }[];
  bankName: {
    name: string;
    code: string;
  };
  accountNumber: number;
  accountName: string;
  businessDescription: string;
  businessAddress: string;
  businessCacNumber: string;
  registeredBusinessName: string;

  subaccount_code: string;
};

export type RETURNTYPE_USERSIGNUPTODBTYPE = Promise<{
  userIdToString: string;
}>;
export type RETURNTYPE_VENDORSIGNUPTODBTYPE = Promise<{
  vendorIdToString: string;
}>;
