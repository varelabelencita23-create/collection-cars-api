import User from "../models/User.model";

export const getSellers = async () => {
  return User.find({ role: "seller" }).select(
    "name email storeInfo.storeName isActive createdAt"
  );
};

export const toggleSuspend = async (id: string) => {
  const user = await User.findById(id);
  if (!user) throw new Error("User not found");
  user.isActive = !user.isActive;
  await user.save();
  return user;
};
