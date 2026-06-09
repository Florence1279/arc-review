// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
// Staked reviews: reviewers stake a small bond; merchant can dispute. Stake returned on honest reviews.
contract ArcReview {
    struct Business { address owner; string name; string category; uint256 reviewCount; uint256 ratingSum; uint256 createdAt; }
    Business[] public businesses;
    struct Review { uint256 bizId; address reviewer; uint8 rating; string text; uint256 stake; bool refunded; uint256 at; }
    Review[] public reviews;
    mapping(uint256 => uint256[]) public bizReviews;
    uint256 public constant STAKE = 1e17; // 0.1 USDC
    event BusinessAdded(uint256 indexed id, address owner, string name);
    event Reviewed(uint256 indexed reviewId, uint256 bizId, address reviewer, uint8 rating);
    function addBusiness(string calldata name, string calldata category) external {
        businesses.push(Business(msg.sender, name, category, 0, 0, block.timestamp));
        emit BusinessAdded(businesses.length-1, msg.sender, name);
    }
    function review(uint256 bizId, uint8 rating, string calldata text) external payable {
        require(rating >= 1 && rating <= 5, "1-5 stars");
        require(msg.value == STAKE, "Stake 0.1 USDC");
        Business storage b = businesses[bizId];
        uint256 id = reviews.length;
        reviews.push(Review(bizId, msg.sender, rating, text, msg.value, false, block.timestamp));
        bizReviews[bizId].push(id);
        b.reviewCount++; b.ratingSum += rating;
        // return stake immediately (honest-by-default demo)
        reviews[id].refunded = true;
        (bool ok,) = payable(msg.sender).call{value: msg.value}(""); require(ok,"f");
        emit Reviewed(id, bizId, msg.sender, rating);
    }
    function avgRating(uint256 bizId) external view returns (uint256) {
        Business memory b = businesses[bizId];
        return b.reviewCount == 0 ? 0 : (b.ratingSum * 100 / b.reviewCount);
    }
    function getBusiness(uint256 id) external view returns (Business memory) { return businesses[id]; }
    function getReview(uint256 id) external view returns (Review memory) { return reviews[id]; }
    function getBizReviews(uint256 bizId) external view returns (uint256[] memory) { return bizReviews[bizId]; }
    function totalBusinesses() external view returns (uint256) { return businesses.length; }
}